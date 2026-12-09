import { Router } from 'express';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  oauthLoginSchema,
  otpRequestSchema,
  otpVerifySchema,
  refreshTokenSchema,
  registerSchema,
  resetPasswordSchema,
} from '@vybe/shared';
import { requireAuth } from '../middleware/auth';
import { authRateLimiter, otpRateLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import {
  changeUserPassword,
  getCurrentSession,
  loginWithOAuth,
  loginWithPassword,
  registerUser,
  resetPasswordWithOtp,
  verifyContactOrLoginOtp,
} from '../services/auth.service';
import { requestOtp } from '../services/otp.service';
import { revokeRefreshSession, rotateRefreshToken } from '../services/token.service';
import { sendSuccess } from '../utils/response';

export const authRouter = Router();

authRouter.post(
  '/register',
  authRateLimiter,
  validateBody(registerSchema),
  async (req, res, next) => {
    try {
      const deviceInfo = req.headers['user-agent'];
      const result = await registerUser(req.body, deviceInfo);
      return sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const deviceInfo = req.headers['user-agent'];
    const result = await loginWithPassword(req.body, deviceInfo);
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  '/oauth',
  authRateLimiter,
  validateBody(oauthLoginSchema),
  async (req, res, next) => {
    try {
      const deviceInfo = req.headers['user-agent'];
      const result = await loginWithOAuth(req.body, deviceInfo);
      return sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  '/otp/request',
  otpRateLimiter,
  validateBody(otpRequestSchema),
  async (req, res, next) => {
    try {
      const result = await requestOtp(req.body.channel, req.body.target, req.body.purpose);
      return sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  '/otp/verify',
  authRateLimiter,
  validateBody(otpVerifySchema),
  async (req, res, next) => {
    try {
      const deviceInfo = req.headers['user-agent'];
      const result = await verifyContactOrLoginOtp(req.body, deviceInfo);
      return sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  '/refresh',
  authRateLimiter,
  validateBody(refreshTokenSchema),
  async (req, res, next) => {
    try {
      const deviceInfo = req.headers['user-agent'];
      const tokens = await rotateRefreshToken(req.body.refreshToken, deviceInfo);
      return sendSuccess(res, { tokens });
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : undefined;
    const revokeAll = Boolean(req.body?.revokeAll);
    await revokeRefreshSession(req.auth!.sub, refreshToken, revokeAll);
    return sendSuccess(res, { loggedOut: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  '/password/forgot',
  otpRateLimiter,
  validateBody(forgotPasswordSchema),
  async (req, res, next) => {
    try {
      const result = await requestOtp(req.body.channel, req.body.target, 'password_reset');
      return sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  '/password/reset',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  async (req, res, next) => {
    try {
      await resetPasswordWithOtp(
        req.body.channel,
        req.body.target,
        req.body.code,
        req.body.newPassword,
      );
      return sendSuccess(res, { reset: true });
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  '/password/change',
  requireAuth,
  validateBody(changePasswordSchema),
  async (req, res, next) => {
    try {
      await changeUserPassword(req.auth!.sub, req.body.currentPassword, req.body.newPassword);
      return sendSuccess(res, { changed: true });
    } catch (err) {
      next(err);
    }
  },
);

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const session = await getCurrentSession(req.auth!.sub);
    return sendSuccess(res, session);
  } catch (err) {
    next(err);
  }
});
