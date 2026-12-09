import { API_ERROR_CODES } from '@vybe/shared';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, string[]>;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const Errors = {
  badRequest: (message: string, details?: Record<string, string[]>) =>
    new AppError(400, API_ERROR_CODES.VALIDATION_ERROR, message, details),
  unauthorized: (message = 'Authentication required', code: string = API_ERROR_CODES.UNAUTHORIZED) =>
    new AppError(401, code, message),
  forbidden: (message = 'You do not have permission to perform this action', code: string = API_ERROR_CODES.FORBIDDEN) =>
    new AppError(403, code, message),
  adultOnlyDating: () =>
    new AppError(
      403,
      API_ERROR_CODES.ADULT_ONLY_DATING,
      'Dating features on VYBE are strictly restricted to adults aged 18 and above.',
    ),
  notFound: (message = 'Resource not found') =>
    new AppError(404, API_ERROR_CODES.NOT_FOUND, message),
  conflict: (message: string) =>
    new AppError(409, API_ERROR_CODES.CONFLICT, message),
  rateLimited: (message = 'Too many requests. Please slow down and try again.') =>
    new AppError(429, API_ERROR_CODES.RATE_LIMITED, message),
};
