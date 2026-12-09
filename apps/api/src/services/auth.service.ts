import bcrypt from 'bcryptjs';
import {
  AuthSessionResponse,
  calculateAgeUtc,
  LoginInput,
  OAuthLoginInput,
  OtpVerifyInput,
  ProfileSummary,
  RegisterInput,
  UserSummary,
} from '@vybe/shared';
import { IProfile, ProfileModel } from '../models/Profile.model';
import { IUser, UserModel } from '../models/User.model';
import { Errors } from '../utils/errors';
import { verifyOAuthIdToken } from './oauth.service';
import { requestOtp, verifyOtpCode } from './otp.service';
import { issueSessionTokens } from './token.service';

const BCRYPT_ROUNDS = 12;

export function serializeUser(user: IUser): UserSummary {
  return {
    id: user._id.toString(),
    email: user.email,
    phone: user.phone,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    isAdult: user.isAdult,
    role: user.role,
    status: user.status,
    subscriptionTier: user.subscriptionTier,
    authProviders: user.authProviders,
    dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().slice(0, 10) : undefined,
  };
}

export function serializeProfile(profile: IProfile, user?: IUser): ProfileSummary {
  const age =
    user?.dateOfBirth && profile.privacySettings?.showAge !== false
      ? calculateAgeUtc(user.dateOfBirth.toISOString().slice(0, 10))
      : undefined;

  return {
    id: profile._id.toString(),
    userId: profile.userId.toString(),
    username: profile.username,
    displayName: profile.displayName,
    bio: profile.bio,
    avatarUrl: profile.avatarUrl,
    photos: profile.photos || [],
    introVideoUrl: profile.introVideoUrl,
    gender: profile.gender,
    datingPreferences: profile.datingPreferences || [],
    relationshipIntention: profile.relationshipIntention,
    interests: profile.interests || [],
    coarseLocation: profile.coarseLocation,
    privacySettings: profile.privacySettings,
    isDatingEnabled: profile.isDatingEnabled,
    isVerified: profile.isVerified,
    onboardingStep: profile.onboardingStep,
    onboardingCompleted: profile.onboardingCompleted,
    ...(age !== undefined ? { age } : {}),
  };
}

async function ensureProfileForUser(user: IUser, displayName?: string, avatarUrl?: string): Promise<IProfile> {
  let profile = await ProfileModel.findOne({ userId: user._id });
  if (!profile) {
    profile = await ProfileModel.create({
      userId: user._id,
      displayName,
      avatarUrl,
      onboardingStep: 'dob',
      onboardingCompleted: false,
    });
  }
  return profile;
}

export async function registerUser(
  input: RegisterInput,
  deviceInfo?: string,
): Promise<AuthSessionResponse & { otpDispatch?: { target: string; expiresInSeconds: number; devOtp?: string } }> {
  const email = input.email?.toLowerCase().trim();
  const phone = input.phone?.trim();

  if (email) {
    const existingEmail = await UserModel.findOne({ email }).lean();
    if (existingEmail) {
      throw Errors.conflict('An account with this email already exists');
    }
  }
  if (phone) {
    const existingPhone = await UserModel.findOne({ phone }).lean();
    if (existingPhone) {
      throw Errors.conflict('An account with this phone number already exists');
    }
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const authProviders = [email ? 'email' : 'phone'] as ('email' | 'phone')[];

  const user = await UserModel.create({
    email,
    phone,
    passwordHash,
    authProviders,
  });

  const profile = await ensureProfileForUser(user, input.displayName);
  const tokens = await issueSessionTokens(user, deviceInfo);

  const channel = email ? 'email' : 'phone';
  const target = (email || phone)!;
  const otpDispatch = await requestOtp(channel, target, 'verify_contact');

  return {
    user: serializeUser(user),
    profile: serializeProfile(profile, user),
    tokens,
    otpDispatch: {
      target: otpDispatch.target,
      expiresInSeconds: otpDispatch.expiresInSeconds,
      ...(otpDispatch.devOtp ? { devOtp: otpDispatch.devOtp } : {}),
    },
  };
}

export async function loginWithPassword(
  input: LoginInput,
  deviceInfo?: string,
): Promise<AuthSessionResponse> {
  const identifier = input.identifier.trim();
  const isEmail = identifier.includes('@');
  const query = isEmail ? { email: identifier.toLowerCase() } : { phone: identifier };

  const user = await UserModel.findOne(query).select('+passwordHash +refreshTokenFamilies');
  if (!user || !user.passwordHash) {
    throw Errors.unauthorized('Invalid credentials');
  }
  if (user.status !== 'active') {
    throw Errors.forbidden(`Account is ${user.status}`);
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) {
    throw Errors.unauthorized('Invalid credentials');
  }

  const profile = await ensureProfileForUser(user);
  const tokens = await issueSessionTokens(user, deviceInfo);

  return {
    user: serializeUser(user),
    profile: serializeProfile(profile, user),
    tokens,
  };
}

export async function verifyContactOrLoginOtp(
  input: OtpVerifyInput,
  deviceInfo?: string,
): Promise<{ verified: true; session?: AuthSessionResponse }> {
  await verifyOtpCode(input.channel, input.target, input.purpose, input.code);

  const normalizedTarget = input.target.trim().toLowerCase();
  const query = input.channel === 'email' ? { email: normalizedTarget } : { phone: normalizedTarget };
  const user = await UserModel.findOne(query).select('+refreshTokenFamilies');

  if (!user) {
    return { verified: true };
  }

  if (input.channel === 'email') {
    user.isEmailVerified = true;
  } else {
    user.isPhoneVerified = true;
  }
  await user.save();

  if (input.purpose === 'login' || input.purpose === 'verify_contact') {
    const profile = await ensureProfileForUser(user);
    const tokens = await issueSessionTokens(user, deviceInfo);
    return {
      verified: true,
      session: {
        user: serializeUser(user),
        profile: serializeProfile(profile, user),
        tokens,
      },
    };
  }

  return { verified: true };
}

export async function loginWithOAuth(
  input: OAuthLoginInput,
  deviceInfo?: string,
): Promise<AuthSessionResponse> {
  const verified = await verifyOAuthIdToken(input);
  const subjectField = `oauthSubjects.${verified.provider}`;

  let user: IUser | null = await UserModel.findOne({ [subjectField]: verified.subject }).select(
    '+refreshTokenFamilies',
  );

  if (!user && verified.email) {
    user = await UserModel.findOne({ email: verified.email }).select('+refreshTokenFamilies');
    if (user) {
      user.oauthSubjects = {
        ...user.oauthSubjects,
        [verified.provider]: verified.subject,
      };
      if (!user.authProviders.includes(verified.provider)) {
        user.authProviders.push(verified.provider);
      }
      user.isEmailVerified = true;
      await user.save();
    }
  }

  if (!user) {
    user = await UserModel.create({
      email: verified.email,
      isEmailVerified: Boolean(verified.email),
      authProviders: [verified.provider],
      oauthSubjects: { [verified.provider]: verified.subject },
    });
  }

  if (user.status !== 'active') {
    throw Errors.forbidden(`Account is ${user.status}`);
  }

  const profile = await ensureProfileForUser(user, verified.displayName, verified.avatarUrl);
  const tokens = await issueSessionTokens(user, deviceInfo);

  return {
    user: serializeUser(user),
    profile: serializeProfile(profile, user),
    tokens,
  };
}

export async function resetPasswordWithOtp(
  channel: 'email' | 'phone',
  target: string,
  code: string,
  newPassword: string,
): Promise<void> {
  await verifyOtpCode(channel, target, 'password_reset', code);

  const normalized = target.trim().toLowerCase();
  const query = channel === 'email' ? { email: normalized } : { phone: normalized };
  const user = await UserModel.findOne(query).select('+passwordHash +refreshTokenFamilies');

  if (!user) {
    throw Errors.notFound('Account not found');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  // Revoke all refresh sessions on password reset
  user.refreshTokenFamilies = [];
  await user.save();
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await UserModel.findById(userId).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw Errors.badRequest('Password change is only available for password-authenticated accounts');
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw Errors.unauthorized('Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();
}

export async function getCurrentSession(userId: string): Promise<{
  user: UserSummary;
  profile: ProfileSummary;
}> {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw Errors.unauthorized('User not found');
  }
  const profile = await ensureProfileForUser(user);
  return {
    user: serializeUser(user),
    profile: serializeProfile(profile, user),
  };
}
