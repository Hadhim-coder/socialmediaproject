import { NextFunction, Request, Response } from 'express';
import { API_ERROR_CODES } from '@vybe/shared';
import { env } from '../config/env';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';

export function notFoundHandler(req: Request, res: Response): Response {
  return sendError(
    res,
    404,
    API_ERROR_CODES.NOT_FOUND,
    `Route ${req.method} ${req.originalUrl} not found`,
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  // Handle MongoDB duplicate key errors cleanly
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: number }).code === 11000
  ) {
    const keyPattern = (err as { keyPattern?: Record<string, unknown> }).keyPattern || {};
    const field = Object.keys(keyPattern)[0] || 'resource';
    return sendError(
      res,
      409,
      API_ERROR_CODES.CONFLICT,
      `An account with this ${field} already exists`,
    );
  }

  if (!env.isTest) {
    console.error('Unhandled API Error:', err);
  }

  return sendError(
    res,
    500,
    API_ERROR_CODES.INTERNAL_ERROR,
    env.isProd ? 'Something went wrong on our end' : (err as Error)?.message || 'Internal error',
  );
}
