import bcrypt from 'bcryptjs';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type ChangePasswordInput,
  type UpdatePublicProfileInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import {
  hashToken,
  signTokenPair,
  toAuthUserDto,
  type RequestMeta,
} from './auth.helpers.js';

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      namaLengkap: true,
      noHp: true,
      avatarUrl: true,
      primaryRole: true,
      isActive: true,
      mahasiswaProfile: {
        select: {
          id: true,
          nim: true,
          angkatan: true,
          statusAkademik: true,
          prodi: { select: { id: true, kodeProdi: true, namaProdi: true, jenjang: true } },
        },
      },
      dosenProfile: {
        select: {
          id: true,
          nidn: true,
          jabatanAkademik: true,
          spesialisasi: true,
          isAsesor: true,
          prodi: { select: { id: true, kodeProdi: true, namaProdi: true, jenjang: true } },
        },
      },
      publicParticipantProfile: {
        select: {
          id: true,
          instansi: true,
          jabatan: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pengguna tidak ditemukan');
  }

  return {
    ...toAuthUserDto(user),
    mahasiswa_profile: user.mahasiswaProfile,
    dosen_profile: user.dosenProfile,
    public_profile: user.publicParticipantProfile,
  };
}

export async function updateMyProfile(
  userId: string,
  input: UpdatePublicProfileInput,
  ip?: string
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, primaryRole: true },
  });
  if (!user) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pengguna tidak ditemukan');
  }

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    if (input.nama_lengkap !== undefined || input.no_hp !== undefined) {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(input.nama_lengkap !== undefined ? { namaLengkap: input.nama_lengkap } : {}),
          ...(input.no_hp !== undefined ? { noHp: input.no_hp } : {}),
        },
      });
    }

    if (
      user.primaryRole === 'peserta_umum' &&
      (input.instansi !== undefined || input.jabatan !== undefined)
    ) {
      await tx.publicParticipantProfile.upsert({
        where: { userId },
        update: {
          ...(input.instansi !== undefined ? { instansi: input.instansi } : {}),
          ...(input.jabatan !== undefined ? { jabatan: input.jabatan } : {}),
        },
        create: {
          userId,
          instansi: input.instansi ?? null,
          jabatan: input.jabatan ?? null,
        },
      });
    }
  });

  await recordActivityLog({
    userId,
    action: 'PROFILE_SELF_UPDATED',
    entityType: 'users',
    entityId: userId,
    ipAddress: ip,
  });

  return getMe(userId);
}

export async function updateMyAvatar(userId: string, avatarUrl: string, ip?: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl },
  });

  await recordActivityLog({
    userId,
    action: 'AVATAR_UPDATED',
    entityType: 'users',
    entityId: userId,
    metadata: { avatarUrl },
    ipAddress: ip,
  });

  return getMe(userId);
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
  meta?: RequestMeta
): Promise<{ changed: boolean; accessToken: string; refreshToken: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, primaryRole: true, passwordHash: true, isActive: true },
  });

  if (!user) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pengguna tidak ditemukan');
  }
  if (!user.isActive) {
    throw new AppError(403, ERROR_CODES.ACCOUNT_INACTIVE, 'Akun Anda sedang dinonaktifkan');
  }

  const isCurrentValid = await bcrypt.compare(input.current_password, user.passwordHash);
  if (!isCurrentValid) {
    throw new AppError(400, ERROR_CODES.INVALID_CREDENTIALS, 'Password saat ini tidak sesuai');
  }

  if (input.current_password === input.new_password) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Password baru tidak boleh sama dengan password saat ini'
    );
  }

  const nextHash = await bcrypt.hash(input.new_password, 12);
  const { pair, refreshExpiresAt } = signTokenPair(user.id, user.primaryRole as UserRole);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash: nextHash },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(pair.refreshToken),
        userAgent: meta?.userAgent ?? null,
        ipAddress: meta?.ipAddress ?? null,
        expiresAt: refreshExpiresAt,
      },
    }),
  ]);

  await recordActivityLog({
    userId,
    action: 'AUTH_PASSWORD_CHANGED',
    entityType: 'users',
    entityId: userId,
    ipAddress: meta?.ipAddress,
  });

  return {
    changed: true,
    accessToken: pair.accessToken,
    refreshToken: pair.refreshToken,
  };
}
