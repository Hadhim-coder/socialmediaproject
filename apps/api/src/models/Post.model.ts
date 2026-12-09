import mongoose, { Document, Schema, Types } from 'mongoose';
import { MediaAsset } from '@vybe/shared';

export interface IPost extends Document {
  authorId: Types.ObjectId;
  media: MediaAsset[];
  caption: string;
  hashtags: string[];
  coarseLocationLabel?: string;
  likesCount: number;
  commentsCount: number;
  savedByUserIds: Types.ObjectId[];
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MediaAssetSchema = new Schema<MediaAsset>(
  {
    id: { type: String, required: true },
    type: { type: String, enum: ['image', 'video'], required: true },
    url: { type: String, required: true },
    thumbnailUrl: { type: String },
    aspectRatio: { type: Number },
  },
  { _id: false },
);

const PostSchema = new Schema<IPost>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    media: { type: [MediaAssetSchema], required: true },
    caption: { type: String, trim: true, maxlength: 2200, default: '' },
    hashtags: { type: [String], default: [], index: true },
    coarseLocationLabel: { type: String, trim: true },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    savedByUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    isArchived: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

PostSchema.index({ createdAt: -1 });
PostSchema.index({ authorId: 1, createdAt: -1 });

export const PostModel = mongoose.model<IPost>('Post', PostSchema);
