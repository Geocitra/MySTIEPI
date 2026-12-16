import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { ERROR_CODES } from '@mystiepi/shared';
import { AppError } from '../errors/AppError.js';

interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as Request['params'];
      }
      if (schemas.query) {
        const parsedQuery = schemas.query.parse(req.query);
        Object.defineProperty(req, 'query', {
          value: parsedQuery,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      next();
    } catch (err) {
      if (err && typeof err === 'object' && 'issues' in err && Array.isArray(err.issues)) {
        const details = err.issues.map((issue: { path?: Array<string | number>; message?: string }) => ({
          field: issue.path?.join('.') || undefined,
          message: issue.message ?? 'Input tidak valid',
        }));
        next(new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Validasi input gagal', details));
        return;
      }
      next(err);
    }
  };
}
