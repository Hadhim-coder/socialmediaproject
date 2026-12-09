import {
  BRAND,
  calculateAgeUtc,
  OnboardingDobInput,
  OnboardingIdentityInput,
  OnboardingInterestsInput,
  OnboardingMediaInput,
  OnboardingPrivacyInput,
  ProfileSummary,
  UserSummary,
} from '@vybe/shared';
import { ProfileModel } from '../models/Profile.model';
import { UserModel } from '../models/User.model';
import { Errors } from '../utils/errors';
import { serializeProfile, serializeUser } from './auth.service';

export async function saveOnboardingDob(
  userId: string,
  input: OnboardingDobInput,
): Promise<{ user: UserSummary; profile: ProfileSummary }> {
  const user = await UserModel.findById(userId);
  if (!user) throw Errors.notFound('User not found');

  const age = calculateAgeUtc(input.dateOfBirth);
  if (age < BRAND.minimumSocialAge) {
    throw Errors.badRequest(`You must be at least ${BRAND.minimumSocialAge} years old to join VYBE`);
  }

  const isAdult = age >= BRAND.minimumDatingAge;
  user.dateOfBirth = new Date(`${input.dateOfBirth}T00:00:00.000Z`);
  user.isAdult = isAdult;
  user.ageVerifiedAt = new Date();
  await user.save();

  const profile = await ProfileModel.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        ...(isAdult ? {} : { isDatingEnabled: false, 'privacySettings.discoverableInDating': false }),
        onboardingStep: 'identity',
      },
    },
    { new: true, upsert: true },
  );

  return {
    user: serializeUser(user),
    profile: serializeProfile(profile, user),
  };
}

export async function isUsernameAvailable(
  username: string,
  excludeUserId?: string,
): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  const existing = await ProfileModel.findOne({ username: normalized }).select('userId').lean();
  if (!existing) return true;
  if (excludeUserId && existing.userId.toString() === excludeUserId) return true;
  return false;
}

export async function saveOnboardingIdentity(
  userId: string,
  input: OnboardingIdentityInput,
): Promise<ProfileSummary> {
  const user = await UserModel.findById(userId);
  if (!user) throw Errors.notFound('User not found');

  if (!user.dateOfBirth) {
    throw Errors.badRequest('Please verify your date of birth first');
  }

  // Enforce adult-only (18+) dating access server-side
  if (input.isDatingEnabled && !user.isAdult) {
    throw Errors.adultOnlyDating();
  }
  if (!user.isAdult && input.datingPreferences.length > 0) {
    throw Errors.adultOnlyDating();
  }
  if (input.isDatingEnabled && input.datingPreferences.length === 0) {
    throw Errors.badRequest('Select at least one dating preference when dating mode is enabled');
  }

  const available = await isUsernameAvailable(input.username, userId);
  if (!available) {
    throw Errors.conflict('This username is already taken');
  }

  const profile = await ProfileModel.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        username: input.username.toLowerCase(),
        displayName: input.displayName,
        bio: input.bio || '',
        gender: input.gender,
        isDatingEnabled: user.isAdult ? input.isDatingEnabled : false,
        datingPreferences: user.isAdult ? input.datingPreferences : [],
        relationshipIntention: user.isAdult ? input.relationshipIntention : undefined,
        onboardingStep: 'media',
      },
    },
    { new: true, upsert: true },
  );

  return serializeProfile(profile, user);
}

export async function saveOnboardingMedia(
  userId: string,
  input: OnboardingMediaInput,
): Promise<ProfileSummary> {
  const user = await UserModel.findById(userId);
  if (!user) throw Errors.notFound('User not found');

  const photos = input.photos.map((p, idx) => ({
    ...p,
    order: idx,
  }));
  const primaryPhoto = photos.find((p) => p.isPrimary) || photos[0];
  if (primaryPhoto) {
    photos.forEach((p) => {
      p.isPrimary = p.id === primaryPhoto.id;
    });
  }

  const profile = await ProfileModel.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        photos,
        avatarUrl: primaryPhoto?.url,
        introVideoUrl: input.introVideoUrl || undefined,
        onboardingStep: 'interests',
      },
    },
    { new: true, upsert: true },
  );

  return serializeProfile(profile, user);
}

export async function saveOnboardingInterests(
  userId: string,
  input: OnboardingInterestsInput,
): Promise<ProfileSummary> {
  const user = await UserModel.findById(userId);
  if (!user) throw Errors.notFound('User not found');

  const uniqueInterests = Array.from(new Set(input.interests.map((i) => i.trim())));

  const profile = await ProfileModel.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        interests: uniqueInterests,
        coarseLocation: input.coarseLocation,
        onboardingStep: 'privacy',
      },
    },
    { new: true, upsert: true },
  );

  return serializeProfile(profile, user);
}

export async function saveOnboardingPrivacyAndComplete(
  userId: string,
  input: OnboardingPrivacyInput,
): Promise<ProfileSummary> {
  const user = await UserModel.findById(userId);
  if (!user) throw Errors.notFound('User not found');

  if (!user.dateOfBirth) {
    throw Errors.badRequest('Date of birth verification is required before completing onboarding');
  }

  const existingProfile = await ProfileModel.findOne({ userId: user._id });
  if (!existingProfile?.username || !existingProfile?.displayName) {
    throw Errors.badRequest('Profile identity must be completed first');
  }

  if (input.discoverableInDating && !user.isAdult) {
    throw Errors.adultOnlyDating();
  }

  existingProfile.privacySettings = {
    ...input,
    discoverableInDating: user.isAdult ? input.discoverableInDating : false,
  };
  existingProfile.onboardingStep = 'completed';
  existingProfile.onboardingCompleted = true;
  await existingProfile.save();

  return serializeProfile(existingProfile, user);
}
