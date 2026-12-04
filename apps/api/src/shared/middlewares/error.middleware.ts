import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ERROR_CODES } from '@mystiepi/shared';
import { AppError } from '../errors/AppError.js';
import { sendError } from '../utils/response.js';

function isPrismaKnownRequestError(
  err: unknown
): err is Prisma.PrismaClientKnownRequestError {
  return err instanceof Prisma.PrismaClientKnownRequestError;
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.errorCode, err.message, err.details);
  }

  if (isPrismaKnownRequestError(err)) {
    if (err.code === 'P2002') {
      return sendError(
        res,
        409,
        ERROR_CODES.CONFLICT,
        'Data sudah terdaftar (konflik nilai unik)'
      );
    }
    if (err.code === 'P2003') {
      return sendError(
        res,
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Referensi data tidak valid atau masih digunakan oleh data lain'
      );
    }
    if (err.code === 'P2025') {
      return sendError(res, 404, ERROR_CODES.NOT_FOUND, 'Data yang diminta tidak ditemukan');
    }
  }

  console.error('[Unhandled Error]', err);
  return sendError(
    res,
    500,
    ERROR_CODES.INTERNAL_ERROR,
    'Terjadi kesalahan internal pada server'
  );
}
