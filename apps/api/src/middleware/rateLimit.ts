import rateLimit from 'express-rate-limit';
import { API_ERROR_CODES } from '@vybe/shared';
import { env } from '../config/env';

const disabledInTest = () => env.isTest;

export const globalRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  skip: disabledInTest,
  message: {
    success: false,
    error: {
      code: API_ERROR_CODES.RATE_LIMITED,
      message: 'Too many requests. Please wait a moment.',
    },
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: disabledInTest,
  message: {
    success: false,
    error: {
      code: API_ERROR_CODES.RATE_LIMITED,
      message: 'Too many authentication attempts. Please try again later.',
    },
  },
});

export const otpRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  skip: disabledInTest,
  message: {
    success: false,
    error: {
      code: API_ERROR_CODES.RATE_LIMITED,
      message: 'Too many OTP requests. Please wait before requesting another code.',
    },
  },
});
