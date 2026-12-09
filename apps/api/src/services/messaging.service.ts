import { Types } from 'mongoose';
import {
  ChatMessage,
  ConversationPreview,
  SendMessageInput,
} from '@vybe/shared';
import { ConversationModel, IConversation } from '../models/Conversation.model';
import { MatchModel } from '../models/Match.model';
import { IMessage, MessageModel } from '../models/Message.model';
import { ProfileModel } from '../models/Profile.model';
import { UserModel } from '../models/User.model';
import { emitToConversation, emitToUser, isUserOnline } from '../realtime/socket';
import { Errors } from '../utils/errors';
import { createNotification } from './notification.service';

function pairKeyFor(a: string, b: string): string {
  return [a, b].sort().join(':');
}

function serializeMessage(
  msg: IMessage,
  replyLookup?: Map<string, IMessage>,
): ChatMessage {
  const replyDoc = msg.replyToMessageId
    ? replyLookup?.get(msg.replyToMessageId.toString())
    : undefined;

  return {
    id: msg._id.toString(),
    conversationId: msg.conversationId.toString(),
    senderId: msg.senderId.toString(),
    type: msg.type,
    text: msg.deletedAt ? 'This message was deleted' : msg.text,
    mediaUrl: msg.deletedAt ? undefined : msg.mediaUrl,
    ...(replyDoc
      ? {
          replyTo: {
            id: replyDoc._id.toString(),
            senderId: replyDoc.senderId.toString(),
            text: replyDoc.deletedAt ? 'Deleted message' : replyDoc.text,
          },
        }
      : {}),
    reactions: msg.reactions || [],
    readByUserIds: (msg.readByUserIds || []).map((id) => id.toString()),
    isEdited: Boolean(msg.isEdited),
    isDeleted: Boolean(msg.deletedAt),
    createdAt: msg.createdAt.toISOString(),
  };
}

async function buildConversationPreview(
  conv: IConversation,
  currentUserId: string,
): Promise<ConversationPreview> {
  const partnerId =
    conv.participants.find((p) => p.toString() !== currentUserId)?.toString() || currentUserId;
  const partnerProfile = await ProfileModel.findOne({
    userId: new Types.ObjectId(partnerId),
  }).lean();

  const unread = conv.unreadCounts?.get(currentUserId) || 0;
  const showOnline = partnerProfile?.privacySettings?.showOnlineStatus !== false;

  return {
    id: conv._id.toString(),
    kind: conv.kind,
    status: conv.status,
    requestedBy: conv.requestedBy?.toString(),
    unreadCount: unread,
    lastMessageText: conv.lastMessageText,
    lastMessageAt: conv.lastMessageAt?.toISOString(),
    lastMessageSenderId: conv.lastMessageSenderId?.toString(),
    partner: {
      userId: partnerId,
      username: partnerProfile?.username || 'vybe.member',
      displayName: partnerProfile?.displayName || 'VYBE Member',
      avatarUrl: partnerProfile?.avatarUrl,
      isVerified: Boolean(partnerProfile?.isVerified),
      isOnline: showOnline && isUserOnline(partnerId),
      coarseCity:
        partnerProfile?.privacySettings?.showCoarseLocation === false
          ? undefined
          : partnerProfile?.coarseLocation?.city,
    },
  };
}

export async function listConversations(currentUserId: string): Promise<ConversationPreview[]> {
  const currentObjId = new Types.ObjectId(currentUserId);
  const conversations = await ConversationModel.find({
    participants: currentObjId,
    blockedByUserIds: { $ne: currentObjId },
  })
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .limit(50);

  return Promise.all(conversations.map((c) => buildConversationPreview(c, currentUserId)));
}

export async function startOrGetConversation(
  currentUserId: string,
  targetUserId: string,
): Promise<ConversationPreview> {
  if (!Types.ObjectId.isValid(targetUserId)) {
    throw Errors.notFound('Recipient user not found');
  }
  if (currentUserId === targetUserId) {
    throw Errors.badRequest('Cannot start a conversation with yourself');
  }

  const pairKey = pairKeyFor(currentUserId, targetUserId);
  let conv = await ConversationModel.findOne({ participantPairKey: pairKey });
  if (conv) {
    if (conv.blockedByUserIds.some((id) => id.toString() === targetUserId)) {
      throw Errors.forbidden('You cannot message this user');
    }
    return buildConversationPreview(conv, currentUserId);
  }

  const [targetUser, targetProfile, match] = await Promise.all([
    UserModel.findById(targetUserId).select('status').lean(),
    ProfileModel.findOne({ userId: new Types.ObjectId(targetUserId) }).lean(),
    MatchModel.findOne({ userPairKey: pairKey }).lean(),
  ]);

  if (!targetUser || targetUser.status !== 'active') {
    throw Errors.notFound('User unavailable');
  }

  if (!match && targetProfile?.privacySettings?.allowMessageRequests === false) {
    throw Errors.forbidden('This user only accepts messages from matches');
  }

  const isMatch = Boolean(match);
  conv = await ConversationModel.create({
    participants: [new Types.ObjectId(currentUserId), new Types.ObjectId(targetUserId)],
    participantPairKey: pairKey,
    kind: isMatch ? 'match' : 'social',
    status: isMatch ? 'active' : 'request',
    requestedBy: isMatch ? undefined : new Types.ObjectId(currentUserId),
    matchId: match?._id,
  });

  return buildConversationPreview(conv, currentUserId);
}

export async function getConversationMessages(
  currentUserId: string,
  conversationId: string,
  limit = 50,
): Promise<{ conversation: ConversationPreview; messages: ChatMessage[] }> {
  if (!Types.ObjectId.isValid(conversationId)) {
    throw Errors.notFound('Conversation not found');
  }

  const conv = await ConversationModel.findById(conversationId);
  if (!conv || !conv.participants.some((p) => p.toString() === currentUserId)) {
    throw Errors.notFound('Conversation not found');
  }

  // Mark unread messages as read for current user
  const currentObjId = new Types.ObjectId(currentUserId);
  await MessageModel.updateMany(
    {
      conversationId: conv._id,
      senderId: { $ne: currentObjId },
      readByUserIds: { $ne: currentObjId },
    },
    { $addToSet: { readByUserIds: currentObjId } },
  );

  if ((conv.unreadCounts?.get(currentUserId) || 0) > 0) {
    conv.unreadCounts.set(currentUserId, 0);
    await conv.save();
    emitToConversation(conversationId, 'conversation:read', {
      conversationId,
      readByUserId: currentUserId,
    });
  }

  const docs = await MessageModel.find({ conversationId: conv._id })
    .sort({ createdAt: -1 })
    .limit(limit);

  const replyIds = docs
    .map((d) => d.replyToMessageId)
    .filter((id): id is Types.ObjectId => Boolean(id));
  const replyDocs =
    replyIds.length > 0 ? await MessageModel.find({ _id: { $in: replyIds } }) : [];
  const replyMap = new Map(replyDocs.map((d) => [d._id.toString(), d]));

  const ordered = docs.reverse().map((m) => serializeMessage(m, replyMap));
  const preview = await buildConversationPreview(conv, currentUserId);

  return { conversation: preview, messages: ordered };
}

export async function sendChatMessage(
  currentUserId: string,
  conversationId: string,
  input: SendMessageInput,
): Promise<ChatMessage> {
  if (!Types.ObjectId.isValid(conversationId)) {
    throw Errors.notFound('Conversation not found');
  }

  const conv = await ConversationModel.findById(conversationId);
  if (!conv || !conv.participants.some((p) => p.toString() === currentUserId)) {
    throw Errors.notFound('Conversation not found');
  }
  if (conv.status === 'blocked' || conv.blockedByUserIds.length > 0) {
    throw Errors.forbidden('Cannot send messages in a blocked conversation');
  }

  let replyLookup: Map<string, IMessage> | undefined;
  let replyObjectId: Types.ObjectId | undefined;
  if (input.replyToMessageId && Types.ObjectId.isValid(input.replyToMessageId)) {
    const targetMsg = await MessageModel.findOne({
      _id: new Types.ObjectId(input.replyToMessageId),
      conversationId: conv._id,
    });
    if (targetMsg) {
      replyObjectId = targetMsg._id as Types.ObjectId;
      replyLookup = new Map([[targetMsg._id.toString(), targetMsg]]);
    }
  }

  const currentObjId = new Types.ObjectId(currentUserId);
  const message = await MessageModel.create({
    conversationId: conv._id,
    senderId: currentObjId,
    type: input.type,
    text: input.text,
    mediaUrl: input.mediaUrl,
    replyToMessageId: replyObjectId,
    readByUserIds: [currentObjId],
  });

  const partnerId = conv.participants.find((p) => p.toString() !== currentUserId)?.toString();
  conv.lastMessageText = input.text.slice(0, 180);
  conv.lastMessageAt = message.createdAt;
  conv.lastMessageSenderId = currentObjId;
  if (partnerId) {
    const prevUnread = conv.unreadCounts?.get(partnerId) || 0;
    conv.unreadCounts.set(partnerId, prevUnread + 1);
  }
  await conv.save();

  const serialized = serializeMessage(message, replyLookup);
  emitToConversation(conversationId, 'message:new', serialized);
  if (partnerId) {
    emitToUser(partnerId, 'conversation:updated', {
      conversationId,
      lastMessage: serialized,
    });
    void createNotification({
      recipientId: partnerId,
      actorId: currentUserId,
      type: 'message',
      title: 'New Message',
      body: input.text.slice(0, 120),
      entityId: conversationId,
      entityType: 'conversation',
    });
  }

  return serialized;
}

export async function editChatMessage(
  currentUserId: string,
  messageId: string,
  text: string,
): Promise<ChatMessage> {
  if (!Types.ObjectId.isValid(messageId)) throw Errors.notFound('Message not found');
  const message = await MessageModel.findById(messageId);
  if (!message) throw Errors.notFound('Message not found');
  if (message.senderId.toString() !== currentUserId) {
    throw Errors.forbidden('You can only edit your own messages');
  }
  if (message.deletedAt) {
    throw Errors.badRequest('Deleted messages cannot be edited');
  }

  message.text = text;
  message.isEdited = true;
  message.editedAt = new Date();
  await message.save();

  const serialized = serializeMessage(message);
  emitToConversation(message.conversationId.toString(), 'message:updated', serialized);
  return serialized;
}

export async function deleteChatMessage(
  currentUserId: string,
  messageId: string,
): Promise<ChatMessage> {
  if (!Types.ObjectId.isValid(messageId)) throw Errors.notFound('Message not found');
  const message = await MessageModel.findById(messageId);
  if (!message) throw Errors.notFound('Message not found');
  if (message.senderId.toString() !== currentUserId) {
    throw Errors.forbidden('You can only delete your own messages');
  }

  message.deletedAt = new Date();
  await message.save();

  const serialized = serializeMessage(message);
  emitToConversation(message.conversationId.toString(), 'message:deleted', serialized);
  return serialized;
}

export async function toggleMessageReaction(
  currentUserId: string,
  messageId: string,
  emoji: string,
): Promise<ChatMessage> {
  if (!Types.ObjectId.isValid(messageId)) throw Errors.notFound('Message not found');
  const message = await MessageModel.findById(messageId);
  if (!message) throw Errors.notFound('Message not found');

  const conv = await ConversationModel.findById(message.conversationId).lean();
  if (!conv || !conv.participants.some((p) => p.toString() === currentUserId)) {
    throw Errors.forbidden();
  }

  const existingIdx = message.reactions.findIndex(
    (r) => r.userId === currentUserId && r.emoji === emoji,
  );
  if (existingIdx >= 0) {
    message.reactions.splice(existingIdx, 1);
  } else {
    message.reactions.push({ userId: currentUserId, emoji });
  }
  await message.save();

  const serialized = serializeMessage(message);
  emitToConversation(message.conversationId.toString(), 'message:reaction', serialized);
  return serialized;
}

export async function acceptMessageRequest(
  currentUserId: string,
  conversationId: string,
): Promise<ConversationPreview> {
  if (!Types.ObjectId.isValid(conversationId)) throw Errors.notFound('Conversation not found');
  const conv = await ConversationModel.findById(conversationId);
  if (!conv || !conv.participants.some((p) => p.toString() === currentUserId)) {
    throw Errors.notFound('Conversation not found');
  }
  conv.status = 'active';
  await conv.save();
  return buildConversationPreview(conv, currentUserId);
}

export async function blockConversation(
  currentUserId: string,
  conversationId: string,
): Promise<void> {
  if (!Types.ObjectId.isValid(conversationId)) throw Errors.notFound('Conversation not found');
  const conv = await ConversationModel.findById(conversationId);
  if (!conv || !conv.participants.some((p) => p.toString() === currentUserId)) {
    throw Errors.notFound('Conversation not found');
  }
  const currentObjId = new Types.ObjectId(currentUserId);
  if (!conv.blockedByUserIds.some((id) => id.toString() === currentUserId)) {
    conv.blockedByUserIds.push(currentObjId);
  }
  conv.status = 'blocked';
  await conv.save();
}
