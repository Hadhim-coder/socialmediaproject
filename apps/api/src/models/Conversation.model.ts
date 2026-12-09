import mongoose, { Document, Schema, Types } from 'mongoose';
import { ConversationStatus } from '@vybe/shared';

export interface IConversation extends Document {
  participants: Types.ObjectId[];
  participantPairKey: string;
  kind: 'match' | 'social';
  status: ConversationStatus;
  requestedBy?: Types.ObjectId;
  matchId?: Types.ObjectId;
  lastMessageText?: string;
  lastMessageAt?: Date;
  lastMessageSenderId?: Types.ObjectId;
  unreadCounts: Map<string, number>;
  blockedByUserIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    participants: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      required: true,
      validate: [(v: Types.ObjectId[]) => v.length === 2, 'Conversation requires 2 participants'],
    },
    participantPairKey: { type: String, required: true, unique: true },
    kind: { type: String, enum: ['match', 'social'], default: 'social' },
    status: { type: String, enum: ['active', 'request', 'blocked'], default: 'active' },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    matchId: { type: Schema.Types.ObjectId, ref: 'Match' },
    lastMessageText: { type: String, trim: true, maxlength: 200 },
    lastMessageAt: { type: Date },
    lastMessageSenderId: { type: Schema.Types.ObjectId, ref: 'User' },
    unreadCounts: { type: Map, of: Number, default: {} },
    blockedByUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

ConversationSchema.index({ participants: 1, lastMessageAt: -1 });

export const ConversationModel = mongoose.model<IConversation>('Conversation', ConversationSchema);
