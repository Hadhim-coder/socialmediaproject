import mongoose, { Document, Schema } from 'mongoose';
import {
  AccountStatus,
  AuthProvider,
  NotificationPreferences,
  SubscriptionTier,
  UserRole,
} from '@vybe/shared';

export interface IRefreshTokenFamily {
  familyId: string;
  currentTokenHash: string;
  usedTokenHashes: string[];
  deviceInfo?: string;
  expiresAt: Date;
  revokedAt?: Date;
}

export interface IPushToken {
  token: string;
  platform: 'ios' | 'android' | 'web';
  updatedAt: Date;
}

export interface IUser extends Document {
  email?: string;
  phone?: string;
  passwordHash?: string;
  authProviders: AuthProvider[];
  oauthSubjects: {
    google?: string;
    apple?: string;
  };
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  dateOfBirth?: Date;
  isAdult: boolean;
  ageVerifiedAt?: Date;
  role: UserRole;
  status: AccountStatus;
  subscriptionTier: SubscriptionTier;
  refreshTokenFamilies: IRefreshTokenFamily[];
  notificationPreferences: NotificationPreferences;
  pushTokens: IPushToken[];
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationPreferencesSchema = new Schema<NotificationPreferences>(
  {
    pushEnabled: { type: Boolean, default: true },
    likes: { type: Boolean, default: true },
    comments: { type: Boolean, default: true },
    follows: { type: Boolean, default: true },
    mentions: { type: Boolean, default: true },
    storyReactions: { type: Boolean, default: true },
    datingLikes: { type: Boolean, default: true },
    matches: { type: Boolean, default: true },
    messages: { type: Boolean, default: true },
    calls: { type: Boolean, default: true },
    systemAnnouncements: { type: Boolean, default: true },
  },
  { _id: false },
);

const PushTokenSchema = new Schema<IPushToken>(
  {
    token: { type: String, required: true },
    platform: { type: String, enum: ['ios', 'android', 'web'], required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const RefreshTokenFamilySchema = new Schema<IRefreshTokenFamily>(
  {
    familyId: { type: String, required: true },
    currentTokenHash: { type: String, required: true },
    usedTokenHashes: { type: [String], default: [] },
    deviceInfo: { type: String },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
  },
  { _id: false },
);

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
      unique: true,
    },
    phone: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    authProviders: {
      type: [String],
      enum: ['email', 'phone', 'google', 'apple'],
      default: [],
    },
    oauthSubjects: {
      google: { type: String, sparse: true, unique: true },
      apple: { type: String, sparse: true, unique: true },
    },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    dateOfBirth: { type: Date },
    isAdult: { type: Boolean, default: false, index: true },
    ageVerifiedAt: { type: Date },
    role: {
      type: String,
      enum: ['user', 'moderator', 'admin', 'super_admin'],
      default: 'user',
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'banned', 'deleted'],
      default: 'active',
      index: true,
    },
    subscriptionTier: {
      type: String,
      enum: ['free', 'vybe_plus', 'vybe_elite'],
      default: 'free',
    },
    refreshTokenFamilies: {
      type: [RefreshTokenFamilySchema],
      default: [],
      select: false,
    },
    notificationPreferences: {
      type: NotificationPreferencesSchema,
      default: () => ({
        pushEnabled: true,
        likes: true,
        comments: true,
        follows: true,
        mentions: true,
        storyReactions: true,
        datingLikes: true,
        matches: true,
        messages: true,
        calls: true,
        systemAnnouncements: true,
      }),
    },
    pushTokens: {
      type: [PushTokenSchema],
      default: [],
      select: false,
    },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

UserSchema.index({ createdAt: -1 });
UserSchema.index({ 'refreshTokenFamilies.familyId': 1 });

export const UserModel = mongoose.model<IUser>('User', UserSchema);
