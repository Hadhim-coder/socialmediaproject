import mongoose, { Document, Schema, Types } from 'mongoose';
import { NotificationType } from '@vybe/shared';

export interface INotification extends Document {
  recipientId: Types.ObjectId;
  actorId?: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  entityId?: string;
  entityType?: 'post' | 'reel' | 'story' | 'match' | 'conversation' | 'profile' | 'system';
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User' },
    type: {
      type: String,
      enum: [
        'like',
        'comment',
        'follow',
        'mention',
        'story_reaction',
        'dating_like',
        'match',
        'message',
        'call',
        'system',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 360 },
    entityId: { type: String },
    entityType: {
      type: String,
      enum: ['post', 'reel', 'story', 'match', 'conversation', 'profile', 'system'],
    },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

NotificationSchema.index({ recipientId: 1, createdAt: -1 });
NotificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export const NotificationModel = mongoose.model<INotification>('Notification', NotificationSchema);
