import mongoose, { Document, Schema, Types } from 'mongoose';
import { MessageReaction, MessageType } from '@vybe/shared';

export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: MessageType;
  text: string;
  mediaUrl?: string;
  replyToMessageId?: Types.ObjectId;
  reactions: MessageReaction[];
  readByUserIds: Types.ObjectId[];
  isEdited: boolean;
  editedAt?: Date;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ReactionSchema = new Schema<MessageReaction>(
  {
    userId: { type: String, required: true },
    emoji: { type: String, required: true },
  },
  { _id: false },
);

const MessageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['text', 'image', 'voice'], default: 'text' },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    mediaUrl: { type: String },
    replyToMessageId: { type: Schema.Types.ObjectId, ref: 'Message' },
    reactions: { type: [ReactionSchema], default: [] },
    readByUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date },
    deletedAt: { type: Date },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

MessageSchema.index({ conversationId: 1, createdAt: -1 });

export const MessageModel = mongoose.model<IMessage>('Message', MessageSchema);
