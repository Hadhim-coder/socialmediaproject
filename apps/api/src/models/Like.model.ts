import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ILike extends Document {
  userId: Types.ObjectId;
  targetType: 'post' | 'reel';
  targetId: Types.ObjectId;
  createdAt: Date;
}

const LikeSchema = new Schema<ILike>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: ['post', 'reel'], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

LikeSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
LikeSchema.index({ targetType: 1, targetId: 1 });

export const LikeModel = mongoose.model<ILike>('Like', LikeSchema);
