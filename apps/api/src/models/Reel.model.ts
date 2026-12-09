import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IReel extends Document {
  creatorId: Types.ObjectId;
  videoUrl: string;
  posterUrl: string;
  caption: string;
  hashtags: string[];
  soundTitle: string;
  soundArtist: string;
  durationSeconds: number;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  savedByUserIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ReelSchema = new Schema<IReel>(
  {
    creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    videoUrl: { type: String, required: true },
    posterUrl: { type: String, required: true },
    caption: { type: String, trim: true, maxlength: 500, default: '' },
    hashtags: { type: [String], default: [], index: true },
    soundTitle: { type: String, trim: true, default: 'Original Sound' },
    soundArtist: { type: String, trim: true, default: 'VYBE Creator' },
    durationSeconds: { type: Number, default: 15, min: 1 },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    sharesCount: { type: Number, default: 0, min: 0 },
    savedByUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

ReelSchema.index({ createdAt: -1 });

export const ReelModel = mongoose.model<IReel>('Reel', ReelSchema);
