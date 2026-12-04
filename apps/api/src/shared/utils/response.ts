import type { Response } from 'express';
import type { ApiErrorResponse, ApiSuccessResponse, PaginationMeta } from '@mystiepi/shared';

interface SuccessOptions<T> {
  statusCode?: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export function sendSuccess<T>(res: Response, options: SuccessOptions<T>): Response {
  const body: ApiSuccessResponse<T> = {
    success: true,
    message: options.message,
    data: options.data,
    ...(options.meta ? { meta: options.meta } : {}),
  };
  return res.status(options.statusCode ?? 200).json(body);
}

export function sendError(
  res: Response,
  statusCode: number,
  errorCode: string,
  message: string,
  details?: Array<{ field?: string; message: string }>
): Response {
  const body: ApiErrorResponse = {
    success: false,
    error_code: errorCode,
    message,
    ...(details ? { details } : {}),
  };
  return res.status(statusCode).json(body);
}
