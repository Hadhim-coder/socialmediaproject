import { API_ERROR_CODES, BRAND } from '@vybe/shared';
import { env } from '../config/env';
import { OtpChannel, OtpPurpose, OtpTokenModel } from '../models/OtpToken.model';
import { generateNumericOtp, sha256 } from '../utils/crypto';
import { AppError } from '../utils/errors';

export interface OtpDispatchResult {
  channel: OtpChannel;
  target: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export async function requestOtp(
  channel: OtpChannel,
  rawTarget: string,
  purpose: OtpPurpose,
): Promise<OtpDispatchResult> {
  const target = rawTarget.trim().toLowerCase();
  const code = generateNumericOtp(BRAND.otpLength);
  const expiresAt = new Date(Date.now() + BRAND.otpExpiryMinutes * 60 * 1000);

  // Invalidate any prior unconsumed OTPs for the same channel+target+purpose
  await OtpTokenModel.updateMany(
    { channel, target, purpose, consumedAt: { $exists: false } },
    { $set: { consumedAt: new Date() } },
  );

  await OtpTokenModel.create({
    channel,
    target,
    purpose,
    codeHash: sha256(code),
    expiresAt,
  });

  // In production, integrate Twilio / SES / Firebase SMS & Email provider here.
  if (!env.isProd && !env.isTest) {
    console.info(`[VYBE OTP] ${channel}:${target} (${purpose}) -> ${code}`);
  }

  return {
    channel,
    target,
    expiresInSeconds: BRAND.otpExpiryMinutes * 60,
    ...(env.shouldExposeDevOtp ? { devOtp: code } : {}),
  };
}

export async function verifyOtpCode(
  channel: OtpChannel,
  rawTarget: string,
  purpose: OtpPurpose,
  code: string,
): Promise<void> {
  const target = rawTarget.trim().toLowerCase();
  const record = await OtpTokenModel.findOne({
    channel,
    target,
    purpose,
    consumedAt: { $exists: false },
  }).sort({ createdAt: -1 });

  if (!record) {
    throw new AppError(400, API_ERROR_CODES.OTP_INVALID, 'No active verification code found');
  }

  if (record.expiresAt <= new Date()) {
    throw new AppError(400, API_ERROR_CODES.OTP_EXPIRED, 'Verification code has expired');
  }

  if (record.attempts >= record.maxAttempts) {
    throw new AppError(
      429,
      API_ERROR_CODES.OTP_LOCKED,
      'Too many failed verification attempts. Please request a new code.',
    );
  }

  const incomingHash = sha256(code.trim());
  if (record.codeHash !== incomingHash) {
    record.attempts += 1;
    await record.save();
    const remaining = Math.max(0, record.maxAttempts - record.attempts);
    throw new AppError(
      400,
      API_ERROR_CODES.OTP_INVALID,
      remaining > 0
        ? `Invalid verification code. ${remaining} attempt(s) remaining.`
        : 'Too many failed verification attempts. Please request a new code.',
    );
  }

  record.consumedAt = new Date();
  await record.save();
}
