import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES, hasAnyRole, ROLE_GROUPS } from '@mystiepi/shared';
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

      if (hasAnyRole(req.user.role, ROLE_GROUPS.ACADEMIC_ADMIN)) {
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
          select: { id: true, ikutTuton: true, tutonActivatedAt: true },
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
        if (!enrollment.ikutTuton) {
          next(
            new AppError(
              403,
              ERROR_CODES.TUTON_ACTIVATION_REQUIRED,
              'Anda memilih tidak mengikuti Tutorial Online (Tuton) pada mata kuliah ini. Ubah di menu Update Tuton untuk mengakses kelas.'
            )
          );
          return;
        }
        if (!enrollment.tutonActivatedAt) {
          const policy = await prisma.academicPolicy.findFirst({
            where: { isDefault: true },
            select: { requireTutonActivation: true },
          });
          if (policy?.requireTutonActivation) {
            const hasAsyncTuton = await prisma.sesiKuliah.count({
              where: { kelasId, deliveryMode: 'ONLINE_ASYNC' },
            });
            if (hasAsyncTuton > 0) {
              next(
                new AppError(
                  403,
                  ERROR_CODES.TUTON_ACTIVATION_REQUIRED,
                  'Anda wajib menyetujui Aktivasi Tuton sebelum mengakses kelas daring ini'
                )
              );
              return;
            }
          }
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
