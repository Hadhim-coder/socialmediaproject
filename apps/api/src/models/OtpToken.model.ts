import mongoose, { Document, Schema } from 'mongoose';

export type OtpPurpose = 'verify_contact' | 'password_reset' | 'login';
export type OtpChannel = 'email' | 'phone';

export interface IOtpToken extends Document {
  channel: OtpChannel;
  target: string;
  purpose: OtpPurpose;
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  consumedAt?: Date;
  createdAt: Date;
}

const OtpTokenSchema = new Schema<IOtpToken>(
  {
    channel: { type: String, enum: ['email', 'phone'], required: true },
    target: { type: String, required: true, trim: true, lowercase: true },
    purpose: {
      type: String,
      enum: ['verify_contact', 'password_reset', 'login'],
      required: true,
    },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

OtpTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
OtpTokenSchema.index({ channel: 1, target: 1, purpose: 1, createdAt: -1 });

export const OtpTokenModel = mongoose.model<IOtpToken>('OtpToken', OtpTokenSchema);
