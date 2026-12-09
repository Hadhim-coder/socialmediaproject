import { API_ERROR_CODES, AuthTokens } from '@vybe/shared';
import { env } from '../config/env';
import { IUser, UserModel } from '../models/User.model';
import {
  generateId,
  sha256,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/crypto';
import { AppError, Errors } from '../utils/errors';

const MAX_ACTIVE_FAMILIES = 6;

export async function issueSessionTokens(
  user: IUser,
  deviceInfo?: string,
): Promise<AuthTokens> {
  const familyId = generateId();
  const jti = generateId();

  const accessToken = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
    isAdult: user.isAdult,
  });

  const refreshToken = signRefreshToken({
    sub: user._id.toString(),
    familyId,
    jti,
  });

  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

  // Prune expired/revoked families and cap active sessions
  const now = new Date();
  const activeFamilies = (user.refreshTokenFamilies || []).filter(
    (f) => !f.revokedAt && f.expiresAt > now,
  );
  if (activeFamilies.length >= MAX_ACTIVE_FAMILIES) {
    activeFamilies.shift();
  }

  activeFamilies.push({
    familyId,
    currentTokenHash: sha256(refreshToken),
    usedTokenHashes: [],
    deviceInfo,
    expiresAt,
  });

  user.refreshTokenFamilies = activeFamilies;
  user.lastLoginAt = now;
  await user.save();

  return {
    accessToken,
    refreshToken,
    expiresInSeconds: env.JWT_ACCESS_TTL_SECONDS,
  };
}

export async function rotateRefreshToken(
  rawRefreshToken: string,
  deviceInfo?: string,
): Promise<AuthTokens> {
  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw Errors.unauthorized('Invalid or expired refresh token');
  }

  const user = await UserModel.findById(payload.sub).select('+refreshTokenFamilies');
  if (!user || user.status !== 'active') {
    throw Errors.unauthorized('Account unavailable');
  }

  const incomingHash = sha256(rawRefreshToken);
  const family = user.refreshTokenFamilies.find((f) => f.familyId === payload.familyId);

  if (!family) {
    throw Errors.unauthorized('Session not found or revoked');
  }

  // Reuse detection: if token was already rotated, compromise is assumed — revoke entire family
  if (family.usedTokenHashes.includes(incomingHash)) {
    family.revokedAt = new Date();
    await user.save();
    throw new AppError(
      401,
      API_ERROR_CODES.TOKEN_REUSE_DETECTED,
      'Refresh token reuse detected. Session has been revoked for security.',
    );
  }

  if (family.revokedAt || family.expiresAt <= new Date()) {
    throw Errors.unauthorized('Session expired or revoked');
  }

  if (family.currentTokenHash !== incomingHash) {
    throw Errors.unauthorized('Invalid refresh token');
  }

  const nextRefreshToken = signRefreshToken({
    sub: user._id.toString(),
    familyId: family.familyId,
    jti: generateId(),
  });

  family.usedTokenHashes.push(incomingHash);
  // Retain bounded history of used hashes for reuse detection
  if (family.usedTokenHashes.length > 25) {
    family.usedTokenHashes = family.usedTokenHashes.slice(-25);
  }
  family.currentTokenHash = sha256(nextRefreshToken);
  if (deviceInfo) family.deviceInfo = deviceInfo;

  const accessToken = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
    isAdult: user.isAdult,
  });

  await user.save();

  return {
    accessToken,
    refreshToken: nextRefreshToken,
    expiresInSeconds: env.JWT_ACCESS_TTL_SECONDS,
  };
}

export async function revokeRefreshSession(
  userId: string,
  rawRefreshToken?: string,
  revokeAll = false,
): Promise<void> {
  const user = await UserModel.findById(userId).select('+refreshTokenFamilies');
  if (!user) return;

  if (revokeAll || !rawRefreshToken) {
    user.refreshTokenFamilies = [];
    await user.save();
    return;
  }

  try {
    const payload = verifyRefreshToken(rawRefreshToken);
    user.refreshTokenFamilies = user.refreshTokenFamilies.filter(
      (f) => f.familyId !== payload.familyId,
    );
    await user.save();
  } catch {
    // Token already invalid/expired; nothing to revoke
  }
}
