import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../errors/AppError.js';

export function requireKelasAccess(paramKey = 'kelasId') {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan'));
        return;
      }

      const rawKelasId = req.params[paramKey];
      const kelasId = typeof rawKelasId === 'string' ? rawKelasId : undefined;
      if (!kelasId) {
        next(new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Parameter kelasId wajib diisi'));
        return;
      }

      if (req.user.role === 'admin_akademik') {
        next();
        return;
      }

      if (req.user.role === 'dosen') {
        const kelas = await prisma.kelasKuliah.findFirst({
          where: { id: kelasId, dosen: { userId: req.user.id } },
          select: { id: true },
        });
        if (!kelas) {
          next(
            new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini')
          );
          return;
        }
        next();
        return;
      }

      if (req.user.role === 'mahasiswa') {
        const enrollment = await prisma.enrollment.findFirst({
          where: {
            kelasId,
            status: 'approved',
            mahasiswa: { userId: req.user.id },
          },
          select: { id: true },
        });
        if (!enrollment) {
          next(
            new AppError(
              403,
              ERROR_CODES.ENROLLMENT_REQUIRED,
              'Anda belum terdaftar atau KRS belum disetujui pada kelas ini'
            )
          );
          return;
        }
        next();
        return;
      }

      next(new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses kelas ditolak'));
    } catch (err) {
      next(err);
    }
  };
}
