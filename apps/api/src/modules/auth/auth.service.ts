import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type AuthUserDto,
  type LoginInput,
  type RegisterPublicInput,
  type UserRole,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import {
  hashToken,
  signTokenPair,
  toAuthUserDto,
  type RefreshTokenPayload,
  type RequestMeta,
} from './auth.helpers.js';

export {
  changePassword,
  getMe,
  updateMyAvatar,
  updateMyProfile,
} from './auth.profile.service.js';

export async function login(
  input: LoginInput,
  meta: RequestMeta
): Promise<{ user: AuthUserDto; accessToken: string; refreshToken: string }> {
  const normalizedIdentifier = input.identifier.trim();

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: normalizedIdentifier.toLowerCase() },
        { mahasiswaProfile: { nim: normalizedIdentifier } },
        { dosenProfile: { nidn: normalizedIdentifier } },
      ],
    },
  });

  if (!user) {
    throw new AppError(
      401,
      ERROR_CODES.INVALID_CREDENTIALS,
      'NIM, NIDN, email, atau password salah'
    );
  }

  if (!user.isActive) {
    throw new AppError(
      403,
      ERROR_CODES.ACCOUNT_INACTIVE,
      'Akun Anda sedang dinonaktifkan. Hubungi Biro Akademik.'
    );
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(
      401,
      ERROR_CODES.INVALID_CREDENTIALS,
      'NIM, NIDN, email, atau password salah'
    );
  }

  const { pair, refreshExpiresAt } = signTokenPair(user.id, user.primaryRole as UserRole);

  await prisma.$transaction([
    prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(pair.refreshToken),
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt: refreshExpiresAt,
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }),
  ]);

  await recordActivityLog({
    userId: user.id,
    action: 'AUTH_LOGIN',
    entityType: 'users',
    entityId: user.id,
    ipAddress: meta.ipAddress,
  });

  return {
    user: toAuthUserDto(user),
    accessToken: pair.accessToken,
    refreshToken: pair.refreshToken,
  };
}

export async function registerPublic(
  input: RegisterPublicInput,
  meta: RequestMeta
): Promise<{ user: AuthUserDto; accessToken: string; refreshToken: string }> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'Email sudah terdaftar');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const createdUser = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        namaLengkap: input.nama_lengkap,
        noHp: input.no_hp ?? null,
        primaryRole: 'peserta_umum',
        isActive: true,
      },
    });

    await tx.publicParticipantProfile.create({
      data: {
        userId: user.id,
        instansi: input.instansi ?? null,
        jabatan: input.jabatan ?? null,
      },
    });

    return user;
  });

  const { pair, refreshExpiresAt } = signTokenPair(
    createdUser.id,
    createdUser.primaryRole as UserRole
  );

  await prisma.refreshToken.create({
    data: {
      userId: createdUser.id,
      tokenHash: hashToken(pair.refreshToken),
      userAgent: meta.userAgent ?? null,
      ipAddress: meta.ipAddress ?? null,
      expiresAt: refreshExpiresAt,
    },
  });

  await recordActivityLog({
    userId: createdUser.id,
    action: 'AUTH_REGISTER_PUBLIC',
    entityType: 'users',
    entityId: createdUser.id,
    ipAddress: meta.ipAddress,
  });

  return {
    user: toAuthUserDto(createdUser),
    accessToken: pair.accessToken,
    refreshToken: pair.refreshToken,
  };
}

export async function refreshSession(
  rawRefreshToken: string,
  meta: RequestMeta
): Promise<{ accessToken: string; refreshToken: string }> {
  let decoded: RefreshTokenPayload;
  try {
    decoded = jwt.verify(rawRefreshToken, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
  } catch {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Refresh token tidak valid atau kedaluwarsa');
  }

  if (decoded.type !== 'refresh' || !decoded.sub) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Refresh token tidak valid');
  }

  const tokenHash = hashToken(rawRefreshToken);

  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const stored = await tx.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: { id: true, primaryRole: true, isActive: true },
        },
      },
    });

    if (!stored || stored.expiresAt < new Date()) {
      throw new AppError(401, ERROR_CODES.TOKEN_EXPIRED, 'Refresh token sudah tidak berlaku');
    }

    if (stored.revokedAt !== null) {
      await tx.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new AppError(401, ERROR_CODES.TOKEN_EXPIRED, 'Refresh token sudah tidak berlaku');
    }

    if (!stored.user.isActive) {
      throw new AppError(403, ERROR_CODES.ACCOUNT_INACTIVE, 'Akun Anda sedang dinonaktifkan');
    }

    const rotated = await tx.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    if (rotated.count !== 1) {
      await tx.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new AppError(401, ERROR_CODES.TOKEN_EXPIRED, 'Refresh token sudah tidak berlaku');
    }

    const { pair, refreshExpiresAt } = signTokenPair(
      stored.user.id,
      stored.user.primaryRole as UserRole
    );

    await tx.refreshToken.create({
      data: {
        userId: stored.user.id,
        tokenHash: hashToken(pair.refreshToken),
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt: refreshExpiresAt,
      },
    });

    return pair;
  });
}

export async function logout(rawRefreshToken?: string): Promise<void> {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
