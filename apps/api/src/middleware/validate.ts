import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { Errors } from '../utils/errors';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const flattened = result.error.flatten().fieldErrors as Record<string, string[]>;
      const firstMessage =
        result.error.errors[0]?.message || 'Validation failed for request body';
      return next(Errors.badRequest(firstMessage, flattened));
    }
    req.body = result.data;
    next();
  };
}
