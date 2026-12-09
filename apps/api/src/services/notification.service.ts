import { Types } from 'mongoose';
import {
  NotificationItem,
  NotificationPreferences,
  NotificationType,
  UpdateNotificationPrefsInput,
} from '@vybe/shared';
import { INotification, NotificationModel } from '../models/Notification.model';
import { ProfileModel } from '../models/Profile.model';
import { UserModel } from '../models/User.model';
import { emitToUser } from '../realtime/socket';
import { Errors } from '../utils/errors';

const DEFAULT_PREFS: NotificationPreferences = {
  pushEnabled: true,
  likes: true,
  comments: true,
  follows: true,
  mentions: true,
  storyReactions: true,
  datingLikes: true,
  matches: true,
  messages: true,
  calls: true,
  systemAnnouncements: true,
};

const TYPE_TO_PREF_KEY: Record<NotificationType, keyof NotificationPreferences> = {
  like: 'likes',
  comment: 'comments',
  follow: 'follows',
  mention: 'mentions',
  story_reaction: 'storyReactions',
  dating_like: 'datingLikes',
  match: 'matches',
  message: 'messages',
  call: 'calls',
  system: 'systemAnnouncements',
};

function serializeNotifications(
  docs: INotification[],
  profileMap: Map<
    string,
    { username?: string; displayName?: string; avatarUrl?: string; isVerified?: boolean }
  >,
): NotificationItem[] {
  return docs.map((n) => {
    const actorId = n.actorId?.toString();
    const actorProfile = actorId ? profileMap.get(actorId) : undefined;
    return {
      id: n._id.toString(),
      type: n.type,
      title: n.title,
      body: n.body,
      entityId: n.entityId,
      entityType: n.entityType,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
      ...(actorId
        ? {
            actor: {
              userId: actorId,
              username: actorProfile?.username || 'vybe.member',
              displayName: actorProfile?.displayName || 'VYBE Member',
              avatarUrl: actorProfile?.avatarUrl,
              isVerified: Boolean(actorProfile?.isVerified),
            },
          }
        : {}),
    };
  });
}

export async function createNotification(input: {
  recipientId: string;
  actorId?: string;
  type: NotificationType;
  title: string;
  body: string;
  entityId?: string;
  entityType?: INotification['entityType'];
}): Promise<NotificationItem | null> {
  if (input.actorId && input.actorId === input.recipientId) {
    return null;
  }

  const recipient = await UserModel.findById(input.recipientId)
    .select('notificationPreferences status')
    .lean();
  if (!recipient || recipient.status !== 'active') return null;

  const prefs = { ...DEFAULT_PREFS, ...(recipient.notificationPreferences || {}) };
  const prefKey = TYPE_TO_PREF_KEY[input.type];
  if (prefKey && prefs[prefKey] === false) {
    return null;
  }

  const doc = await NotificationModel.create({
    recipientId: new Types.ObjectId(input.recipientId),
    actorId: input.actorId ? new Types.ObjectId(input.actorId) : undefined,
    type: input.type,
    title: input.title,
    body: input.body,
    entityId: input.entityId,
    entityType: input.entityType,
  });

  const actorProfile = input.actorId
    ? await ProfileModel.findOne({ userId: new Types.ObjectId(input.actorId) })
        .select('username displayName avatarUrl isVerified')
        .lean()
    : null;

  const profileMap = new Map();
  if (input.actorId && actorProfile) {
    profileMap.set(input.actorId, actorProfile);
  }

  const [serialized] = serializeNotifications([doc], profileMap);
  emitToUser(input.recipientId, 'notification:new', serialized);

  // Note: If FCM is configured in production and prefs.pushEnabled is true,
  // dispatch push payload to recipient.pushTokens here.

  return serialized;
}

export async function listNotifications(
  userId: string,
  page = 1,
  limit = 25,
  types?: NotificationType[],
): Promise<{ notifications: NotificationItem[]; unreadCount: number; hasMore: boolean }> {
  const recipientObjId = new Types.ObjectId(userId);
  const query: Record<string, unknown> = { recipientId: recipientObjId };
  if (types && types.length > 0) {
    query.type = { $in: types };
  }

  const skip = (page - 1) * limit;
  const [rawDocs, unreadCount] = await Promise.all([
    NotificationModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit + 1),
    NotificationModel.countDocuments({ recipientId: recipientObjId, isRead: false }),
  ]);

  const hasMore = rawDocs.length > limit;
  const docs = rawDocs.slice(0, limit);

  const actorIds = Array.from(
    new Set(
      docs
        .map((d) => d.actorId?.toString())
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const profiles =
    actorIds.length > 0
      ? await ProfileModel.find({
          userId: { $in: actorIds.map((id) => new Types.ObjectId(id)) },
        })
          .select('userId username displayName avatarUrl isVerified')
          .lean()
      : [];

  const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

  return {
    notifications: serializeNotifications(docs, profileMap),
    unreadCount,
    hasMore,
  };
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return NotificationModel.countDocuments({
    recipientId: new Types.ObjectId(userId),
    isRead: false,
  });
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
): Promise<{ unreadCount: number }> {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw Errors.notFound('Notification not found');
  }
  const updated = await NotificationModel.findOneAndUpdate(
    {
      _id: new Types.ObjectId(notificationId),
      recipientId: new Types.ObjectId(userId),
    },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true },
  );
  if (!updated) throw Errors.notFound('Notification not found');

  const unreadCount = await getUnreadNotificationCount(userId);
  return { unreadCount };
}

export async function markAllNotificationsRead(userId: string): Promise<{ unreadCount: number }> {
  await NotificationModel.updateMany(
    { recipientId: new Types.ObjectId(userId), isRead: false },
    { $set: { isRead: true, readAt: new Date() } },
  );
  return { unreadCount: 0 };
}

export async function getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
  const user = await UserModel.findById(userId).select('notificationPreferences').lean();
  if (!user) throw Errors.notFound('User not found');
  return { ...DEFAULT_PREFS, ...(user.notificationPreferences || {}) };
}

export async function updateNotificationPreferences(
  userId: string,
  input: UpdateNotificationPrefsInput,
): Promise<NotificationPreferences> {
  const current = await getNotificationPreferences(userId);
  const next: NotificationPreferences = { ...current, ...input };

  await UserModel.findByIdAndUpdate(userId, {
    $set: { notificationPreferences: next },
  });

  return next;
}

export async function registerPushToken(
  userId: string,
  token: string,
  platform: 'ios' | 'android' | 'web',
): Promise<void> {
  const user = await UserModel.findById(userId).select('+pushTokens');
  if (!user) throw Errors.notFound('User not found');

  const existing = (user.pushTokens || []).filter((t) => t.token !== token);
  existing.push({ token, platform, updatedAt: new Date() });
  user.pushTokens = existing.slice(-5);
  await user.save();
}
