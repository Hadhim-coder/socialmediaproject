import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMatch extends Document {
  users: Types.ObjectId[];
  userPairKey: string;
  compatibilityScore: number;
  isSuperMatch: boolean;
  matchedAt: Date;
  createdAt: Date;
}

const MatchSchema = new Schema<IMatch>(
  {
    users: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      required: true,
      validate: [(v: Types.ObjectId[]) => v.length === 2, 'Match must contain exactly 2 users'],
    },
    userPairKey: { type: String, required: true, unique: true },
    compatibilityScore: { type: Number, default: 85, min: 0, max: 100 },
    isSuperMatch: { type: Boolean, default: false },
    matchedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

MatchSchema.index({ users: 1, matchedAt: -1 });

export const MatchModel = mongoose.model<IMatch>('Match', MatchSchema);
