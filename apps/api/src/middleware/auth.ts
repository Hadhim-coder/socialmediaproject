import { NextFunction, Request, Response } from 'express';
import { API_ERROR_CODES, UserRole } from '@vybe/shared';
import { UserModel } from '../models/User.model';
import { AccessTokenPayload, verifyAccessToken } from '../utils/crypto';
import { AppError, Errors } from '../utils/errors';

declare global {
  namespace Express {
    interface Request {
      auth?: AccessTokenPayload;
    }
  }
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw Errors.unauthorized('Missing or invalid authorization header');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw Errors.unauthorized('Missing access token');
    }

    let payload: AccessTokenPayload;
    try {
      payload = verifyAccessToken(token);
    } catch (err: unknown) {
      const isExpired = err instanceof Error && err.name === 'TokenExpiredError';
      throw new AppError(
        401,
        isExpired ? API_ERROR_CODES.TOKEN_EXPIRED : API_ERROR_CODES.UNAUTHORIZED,
        isExpired ? 'Access token expired' : 'Invalid access token',
      );
    }

    const user = await UserModel.findById(payload.sub).select('status role isAdult').lean();
    if (!user) {
      throw Errors.unauthorized('Account not found');
    }
    if (user.status !== 'active') {
      throw new AppError(
        403,
        API_ERROR_CODES.ACCOUNT_SUSPENDED,
        `Account is currently ${user.status}`,
      );
    }

    req.auth = {
      sub: payload.sub,
      role: user.role,
      isAdult: user.isAdult,
      type: 'access',
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdult(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth?.isAdult) {
    return next(Errors.adultOnlyDating());
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return next(Errors.forbidden());
    }
    next();
  };
}
