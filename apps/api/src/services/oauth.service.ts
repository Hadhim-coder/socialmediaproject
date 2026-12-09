import { OAuthLoginInput } from '@vybe/shared';
import { env } from '../config/env';
import { sha256 } from '../utils/crypto';
import { Errors } from '../utils/errors';

export interface VerifiedOAuthIdentity {
  provider: 'google' | 'apple';
  subject: string;
  email?: string;
  displayName?: string;
  avatarUrl?: string;
}

/**
 * Verifies Google / Apple OAuth ID tokens.
 * In production with GOOGLE_CLIENT_ID configured, validates token signatures via JWKS/Google tokeninfo.
 * In development/test, supports deterministic dev tokens (e.g. `dev-google-...`) or JWT-like test payloads.
 */
export async function verifyOAuthIdToken(
  input: OAuthLoginInput,
): Promise<VerifiedOAuthIdentity> {
  const { provider, idToken, email, displayName, avatarUrl } = input;

  if (env.isProd && provider === 'google' && env.GOOGLE_CLIENT_ID) {
    const resp = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
    );
    if (!resp.ok) {
      throw Errors.unauthorized('Invalid Google ID token');
    }
    const payload = (await resp.json()) as {
      sub?: string;
      aud?: string;
      email?: string;
      name?: string;
      picture?: string;
    };
    if (!payload.sub || payload.aud !== env.GOOGLE_CLIENT_ID) {
      throw Errors.unauthorized('Google token audience mismatch');
    }
    return {
      provider: 'google',
      subject: payload.sub,
      email: payload.email?.toLowerCase(),
      displayName: payload.name || displayName,
      avatarUrl: payload.picture || avatarUrl,
    };
  }

  if (env.isProd) {
    throw Errors.unauthorized(`${provider} OAuth verifier is not configured for production`);
  }

  // Development & automated test deterministic verification
  const subject = `${provider}_${sha256(idToken).slice(0, 24)}`;
  return {
    provider,
    subject,
    email: email?.toLowerCase(),
    displayName,
    avatarUrl,
  };
}
