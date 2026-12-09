import mongoose, { Document, Schema, Types } from 'mongoose';
import {
  CoarseLocation,
  DatingPreference,
  Gender,
  OnboardingStep,
  PrivacySettings,
  ProfilePhoto,
  RelationshipIntention,
} from '@vybe/shared';

export interface IProfile extends Document {
  userId: Types.ObjectId;
  username?: string;
  displayName?: string;
  bio: string;
  profession?: string;
  education?: string;
  avatarUrl?: string;
  photos: ProfilePhoto[];
  introVideoUrl?: string;
  gender?: Gender;
  datingPreferences: DatingPreference[];
  relationshipIntention?: RelationshipIntention;
  interests: string[];
  coarseLocation?: CoarseLocation;
  privacySettings: PrivacySettings;
  isDatingEnabled: boolean;
  isVerified: boolean;
  onboardingStep: OnboardingStep;
  onboardingCompleted: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProfilePhotoSchema = new Schema<ProfilePhoto>(
  {
    id: { type: String, required: true },
    url: { type: String, required: true },
    isPrimary: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const CoarseLocationSchema = new Schema<CoarseLocation>(
  {
    city: { type: String, required: true, trim: true },
    region: { type: String, trim: true },
    country: { type: String, required: true, trim: true },
    searchRadiusKm: { type: Number, default: 35, min: 5, max: 160 },
  },
  { _id: false },
);

const PrivacySettingsSchema = new Schema<PrivacySettings>(
  {
    profileVisibility: {
      type: String,
      enum: ['everyone', 'matches_and_followers', 'private'],
      default: 'everyone',
    },
    showAge: { type: Boolean, default: true },
    showCoarseLocation: { type: Boolean, default: true },
    showOnlineStatus: { type: Boolean, default: true },
    showReadReceipts: { type: Boolean, default: true },
    allowMessageRequests: { type: Boolean, default: true },
    discoverableInDating: { type: Boolean, default: true },
  },
  { _id: false },
);

const ProfileSchema = new Schema<IProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    username: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
      unique: true,
    },
    displayName: { type: String, trim: true, maxlength: 50 },
    bio: { type: String, trim: true, maxlength: 280, default: '' },
    profession: { type: String, trim: true, maxlength: 80 },
    education: { type: String, trim: true, maxlength: 80 },
    avatarUrl: { type: String },
    photos: { type: [ProfilePhotoSchema], default: [] },
    introVideoUrl: { type: String },
    gender: {
      type: String,
      enum: [
        'woman',
        'man',
        'non_binary',
        'trans_woman',
        'trans_man',
        'genderqueer',
        'prefer_not_to_say',
      ],
    },
    datingPreferences: {
      type: [String],
      enum: ['women', 'men', 'non_binary', 'everyone'],
      default: [],
    },
    relationshipIntention: {
      type: String,
      enum: [
        'long_term',
        'short_term_open',
        'meaningful_connection',
        'casual_dates',
        'new_friends',
        'figuring_it_out',
      ],
    },
    interests: { type: [String], default: [] },
    coarseLocation: { type: CoarseLocationSchema },
    privacySettings: {
      type: PrivacySettingsSchema,
      default: () => ({
        profileVisibility: 'everyone',
        showAge: true,
        showCoarseLocation: true,
        showOnlineStatus: true,
        showReadReceipts: true,
        allowMessageRequests: true,
        discoverableInDating: true,
      }),
    },
    isDatingEnabled: { type: Boolean, default: false, index: true },
    isVerified: { type: Boolean, default: false },
    onboardingStep: {
      type: String,
      enum: ['dob', 'identity', 'media', 'interests', 'privacy', 'completed'],
      default: 'dob',
    },
    onboardingCompleted: { type: Boolean, default: false, index: true },
    followersCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
    postsCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

ProfileSchema.index({ 'coarseLocation.city': 1, isDatingEnabled: 1 });
ProfileSchema.index({ interests: 1 });

export const ProfileModel = mongoose.model<IProfile>('Profile', ProfileSchema);
