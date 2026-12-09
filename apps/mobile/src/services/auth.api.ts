import {
  AuthSessionResponse,
  LoginInput,
  OAuthLoginInput,
  OnboardingDobInput,
  OnboardingIdentityInput,
  OnboardingInterestsInput,
  OnboardingMediaInput,
  OnboardingPrivacyInput,
  OtpRequestInput,
  OtpVerifyInput,
  ProfileSummary,
  RegisterInput,
  UserSummary,
} from '@vybe/shared';
import { apiRequest } from './api';

export interface RegisterResponse extends AuthSessionResponse {
  otpDispatch?: {
    target: string;
    expiresInSeconds: number;
    devOtp?: string;
  };
}

export interface OtpDispatchResponse {
  channel: 'email' | 'phone';
  target: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export const authApi = {
  register: (input: RegisterInput) =>
    apiRequest<RegisterResponse>('/auth/register', { method: 'POST', body: input }),

  login: (input: LoginInput) =>
    apiRequest<AuthSessionResponse>('/auth/login', { method: 'POST', body: input }),

  oauth: (input: OAuthLoginInput) =>
    apiRequest<AuthSessionResponse>('/auth/oauth', { method: 'POST', body: input }),

  requestOtp: (input: OtpRequestInput) =>
    apiRequest<OtpDispatchResponse>('/auth/otp/request', { method: 'POST', body: input }),

  verifyOtp: (input: OtpVerifyInput) =>
    apiRequest<{ verified: true; session?: AuthSessionResponse }>('/auth/otp/verify', {
      method: 'POST',
      body: input,
    }),

  forgotPassword: (channel: 'email' | 'phone', target: string) =>
    apiRequest<OtpDispatchResponse>('/auth/password/forgot', {
      method: 'POST',
      body: { channel, target },
    }),

  resetPassword: (
    channel: 'email' | 'phone',
    target: string,
    code: string,
    newPassword: string,
  ) =>
    apiRequest<{ reset: true }>('/auth/password/reset', {
      method: 'POST',
      body: { channel, target, code, newPassword },
    }),

  me: () =>
    apiRequest<{ user: UserSummary; profile: ProfileSummary }>('/auth/me', {
      method: 'GET',
      authenticated: true,
    }),

  logout: (refreshToken?: string | null) =>
    apiRequest<{ loggedOut: true }>('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
      authenticated: true,
    }),
};

export const onboardingApi = {
  checkUsername: (username: string) =>
    apiRequest<{ username: string; available: boolean }>(
      `/onboarding/username-available?username=${encodeURIComponent(username)}`,
      { method: 'GET', authenticated: true },
    ),

  saveDob: (input: OnboardingDobInput) =>
    apiRequest<{ user: UserSummary; profile: ProfileSummary }>('/onboarding/dob', {
      method: 'PUT',
      body: input,
      authenticated: true,
    }),

  saveIdentity: (input: OnboardingIdentityInput) =>
    apiRequest<{ profile: ProfileSummary }>('/onboarding/identity', {
      method: 'PUT',
      body: input,
      authenticated: true,
    }),

  saveMedia: (input: OnboardingMediaInput) =>
    apiRequest<{ profile: ProfileSummary }>('/onboarding/media', {
      method: 'PUT',
      body: input,
      authenticated: true,
    }),

  saveInterests: (input: OnboardingInterestsInput) =>
    apiRequest<{ profile: ProfileSummary }>('/onboarding/interests', {
      method: 'PUT',
      body: input,
      authenticated: true,
    }),

  savePrivacy: (input: OnboardingPrivacyInput) =>
    apiRequest<{ profile: ProfileSummary }>('/onboarding/privacy', {
      method: 'PUT',
      body: input,
      authenticated: true,
    }),
};
