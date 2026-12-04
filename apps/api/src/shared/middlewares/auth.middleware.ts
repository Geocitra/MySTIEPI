import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ERROR_CODES, type UserRole } from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../errors/AppError.js';

interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  type: 'access';
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Token autentikasi tidak ditemukan'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Format token tidak valid'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    if (decoded.type !== 'access' || !decoded.sub) {
      next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Token tidak valid'));
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, primaryRole: true, isActive: true },
    });

    if (!user) {
      next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Akun pengguna tidak ditemukan'));
      return;
    }

    if (!user.isActive) {
      next(new AppError(403, ERROR_CODES.ACCOUNT_INACTIVE, 'Akun Anda sedang dinonaktifkan'));
      return;
    }

    req.user = {
      id: user.id,
      role: user.primaryRole as UserRole,
    };

    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next(new AppError(401, ERROR_CODES.TOKEN_EXPIRED, 'Sesi berakhir, silakan refresh atau login ulang'));
      return;
    }
    next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Token tidak valid atau rusak'));
  }
}

export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  void requireAuth(req, res, next);
}

export function requireRole(allowedRoles: readonly UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan'));
      return;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          ERROR_CODES.FORBIDDEN,
          'Anda tidak memiliki hak akses untuk sumber daya ini'
        )
      );
      return;
    }

    next();
  };
}
