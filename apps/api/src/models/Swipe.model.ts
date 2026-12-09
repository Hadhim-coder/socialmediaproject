import mongoose, { Document, Schema, Types } from 'mongoose';
import { SwipeAction } from '@vybe/shared';

export interface ISwipe extends Document {
  swiperId: Types.ObjectId;
  targetUserId: Types.ObjectId;
  action: SwipeAction;
  createdAt: Date;
}

const SwipeSchema = new Schema<ISwipe>(
  {
    swiperId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ['like', 'pass', 'super_like'], required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

SwipeSchema.index({ swiperId: 1, targetUserId: 1 }, { unique: true });
SwipeSchema.index({ targetUserId: 1, action: 1 });

export const SwipeModel = mongoose.model<ISwipe>('Swipe', SwipeSchema);
