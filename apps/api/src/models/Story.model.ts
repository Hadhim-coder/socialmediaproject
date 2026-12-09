import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IStory extends Document {
  authorId: Types.ObjectId;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption?: string;
  visibility: 'everyone' | 'close_friends';
  viewerIds: Types.ObjectId[];
  expiresAt: Date;
  createdAt: Date;
}

const StorySchema = new Schema<IStory>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mediaUrl: { type: String, required: true },
    mediaType: { type: String, enum: ['image', 'video'], default: 'image' },
    caption: { type: String, trim: true, maxlength: 200 },
    visibility: { type: String, enum: ['everyone', 'close_friends'], default: 'everyone' },
    viewerIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

StorySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
StorySchema.index({ authorId: 1, createdAt: -1 });

export const StoryModel = mongoose.model<IStory>('Story', StorySchema);
