import { z } from 'zod';
import {
  BRAND,
  DATING_PREFERENCES,
  GENDERS,
  PROFILE_VISIBILITY_OPTIONS,
  RELATIONSHIP_INTENTIONS,
} from './constants';

const phoneRegex = /^\+[1-9]\d{7,14}$/;
const usernameRegex = /^[a-z0-9._]{3,24}$/;

export function calculateAgeUtc(dobIsoDate: string, referenceDate: Date = new Date()): number {
  const dob = new Date(dobIsoDate);
  if (Number.isNaN(dob.getTime())) {
    return -1;
  }
  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth();
  const refDay = referenceDate.getUTCDate();

  let age = refYear - dob.getUTCFullYear();
  const monthDiff = refMonth - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && refDay < dob.getUTCDate())) {
    age -= 1;
  }
  return age;
}

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const registerSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Please enter a valid email address').optional(),
    phone: z
      .string()
      .trim()
      .regex(phoneRegex, 'Use E.164 format, e.g. +919876543210')
      .optional(),
    password: passwordSchema,
    displayName: z.string().trim().min(2).max(50).optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either email or phone number is required',
    path: ['email'],
  });

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(3, 'Enter your email or phone number'),
    password: z.string().min(1, 'Password is required'),
  });

export const otpRequestSchema = z.object({
  channel: z.enum(['email', 'phone']),
  target: z.string().trim().min(3),
  purpose: z.enum(['verify_contact', 'password_reset', 'login']),
});

export const otpVerifySchema = z.object({
  channel: z.enum(['email', 'phone']),
  target: z.string().trim().min(3),
  purpose: z.enum(['verify_contact', 'password_reset', 'login']),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
});

export const oauthLoginSchema = z.object({
  provider: z.enum(['google', 'apple']),
  idToken: z.string().min(10, 'Invalid provider token'),
  email: z.string().trim().toLowerCase().email().optional(),
  displayName: z.string().trim().min(1).max(60).optional(),
  avatarUrl: z.string().url().optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(20, 'Refresh token is required'),
});

export const forgotPasswordSchema = z.object({
  channel: z.enum(['email', 'phone']),
  target: z.string().trim().min(3),
});

export const resetPasswordSchema = z.object({
  channel: z.enum(['email', 'phone']),
  target: z.string().trim().min(3),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
  newPassword: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

export const onboardingDobSchema = z.object({
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be YYYY-MM-DD')
    .refine((val) => {
      const age = calculateAgeUtc(val);
      return age >= BRAND.minimumSocialAge && age <= 115;
    }, `You must be at least ${BRAND.minimumSocialAge} years old to join VYBE`),
});

export const onboardingIdentitySchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(usernameRegex, 'Username must be 3–24 characters using a-z, 0-9, . or _'),
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(50),
  bio: z.string().trim().max(BRAND.maxBioLength).optional().default(''),
  gender: z.enum(GENDERS),
  isDatingEnabled: z.boolean().default(true),
  datingPreferences: z.array(z.enum(DATING_PREFERENCES)).default([]),
  relationshipIntention: z.enum(RELATIONSHIP_INTENTIONS).optional(),
});

export const profilePhotoSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1).refine(
    (val) => val.startsWith('https://') || val.startsWith('http://') || val.startsWith('data:image/') || val.startsWith('file://'),
    'Must be a valid image URL or local media reference',
  ),
  isPrimary: z.boolean(),
  order: z.number().int().min(0).max(10),
});

export const onboardingMediaSchema = z.object({
  photos: z
    .array(profilePhotoSchema)
    .min(BRAND.minGalleryPhotos, 'Add at least 1 profile photo')
    .max(BRAND.maxGalleryPhotos, `Maximum ${BRAND.maxGalleryPhotos} photos allowed`),
  introVideoUrl: z.string().url().optional().or(z.literal('')),
});

export const onboardingInterestsSchema = z.object({
  interests: z
    .array(z.string().trim().min(1).max(40))
    .min(BRAND.minInterests, `Select at least ${BRAND.minInterests} interests`)
    .max(BRAND.maxInterests, `Select up to ${BRAND.maxInterests} interests`),
  coarseLocation: z.object({
    city: z.string().trim().min(2, 'City is required').max(80),
    region: z.string().trim().max(80).optional(),
    country: z.string().trim().min(2, 'Country is required').max(80),
    searchRadiusKm: z.number().int().min(5).max(BRAND.maxSearchRadiusKm).default(BRAND.defaultSearchRadiusKm),
  }),
});

export const onboardingPrivacySchema = z.object({
  profileVisibility: z.enum(PROFILE_VISIBILITY_OPTIONS),
  showAge: z.boolean(),
  showCoarseLocation: z.boolean(),
  showOnlineStatus: z.boolean(),
  showReadReceipts: z.boolean(),
  allowMessageRequests: z.boolean(),
  discoverableInDating: z.boolean(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OtpRequestInput = z.infer<typeof otpRequestSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
export type OAuthLoginInput = z.infer<typeof oauthLoginSchema>;
export type OnboardingDobInput = z.infer<typeof onboardingDobSchema>;
export type OnboardingIdentityInput = z.infer<typeof onboardingIdentitySchema>;
export type OnboardingMediaInput = z.infer<typeof onboardingMediaSchema>;
export type OnboardingInterestsInput = z.infer<typeof onboardingInterestsSchema>;
export type OnboardingPrivacyInput = z.infer<typeof onboardingPrivacySchema>;

export const createCommentSchema = z.object({
  text: z.string().trim().min(1, 'Comment cannot be empty').max(500, 'Comment is too long'),
});

export const swipeInputSchema = z.object({
  targetUserId: z.string().min(1, 'Target user is required'),
  action: z.enum(['like', 'pass', 'super_like']),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type SwipeInput = z.infer<typeof swipeInputSchema>;

export const createConversationSchema = z.object({
  targetUserId: z.string().min(1, 'Recipient user is required'),
});

export const sendMessageSchema = z.object({
  type: z.enum(['text', 'image', 'voice']).default('text'),
  text: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  mediaUrl: z.string().url().optional(),
  replyToMessageId: z.string().optional(),
});

export const editMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(2000),
});

export const reactMessageSchema = z.object({
  emoji: z.string().trim().min(1).max(8),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type EditMessageInput = z.infer<typeof editMessageSchema>;
export type ReactMessageInput = z.infer<typeof reactMessageSchema>;

export const notificationPreferencesSchema = z.object({
  pushEnabled: z.boolean().optional(),
  likes: z.boolean().optional(),
  comments: z.boolean().optional(),
  follows: z.boolean().optional(),
  mentions: z.boolean().optional(),
  storyReactions: z.boolean().optional(),
  datingLikes: z.boolean().optional(),
  matches: z.boolean().optional(),
  messages: z.boolean().optional(),
  calls: z.boolean().optional(),
  systemAnnouncements: z.boolean().optional(),
});

export const registerPushTokenSchema = z.object({
  token: z.string().min(10, 'Invalid push token').max(512),
  platform: z.enum(['ios', 'android', 'web']),
});

export type UpdateNotificationPrefsInput = z.infer<typeof notificationPreferencesSchema>;
export type RegisterPushTokenInput = z.infer<typeof registerPushTokenSchema>;
