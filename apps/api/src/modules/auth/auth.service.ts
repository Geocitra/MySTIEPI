import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type AuthUserDto,
  type LoginInput,
  type RegisterPublicInput,
  type UpdatePublicProfileInput,
  type UserRole,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: 'refresh';
  exp?: number;
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function toAuthUserDto(user: {
  id: string;
  email: string;
  namaLengkap: string;
  noHp: string | null;
  avatarUrl: string | null;
  primaryRole: string;
  isActive: boolean;
}): AuthUserDto {
  return {
    id: user.id,
    email: user.email,
    nama_lengkap: user.namaLengkap,
    no_hp: user.noHp,
    avatar_url: user.avatarUrl,
    primary_role: user.primaryRole as UserRole,
    is_active: user.isActive,
  };
}

function signTokenPair(userId: string, role: UserRole): {
  pair: TokenPair;
  refreshExpiresAt: Date;
} {
  const accessOpts: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  };
  const refreshOpts: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  };

  const accessToken = jwt.sign(
    { sub: userId, role, type: 'access' },
    env.JWT_ACCESS_SECRET,
    accessOpts
  );

  const jti = crypto.randomUUID();
  const refreshToken = jwt.sign(
    { sub: userId, jti, type: 'refresh' },
    env.JWT_REFRESH_SECRET,
    refreshOpts
  );

  const decoded = jwt.decode(refreshToken) as RefreshTokenPayload | null;
  const refreshExpiresAt = decoded?.exp
    ? new Date(decoded.exp * 1000)
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return { pair: { accessToken, refreshToken }, refreshExpiresAt };
}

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
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: { id: true, primaryRole: true, isActive: true },
      },
    },
  });

  if (!stored || stored.revokedAt !== null || stored.expiresAt < new Date()) {
    throw new AppError(401, ERROR_CODES.TOKEN_EXPIRED, 'Refresh token sudah tidak berlaku');
  }

  if (!stored.user.isActive) {
    throw new AppError(403, ERROR_CODES.ACCOUNT_INACTIVE, 'Akun Anda sedang dinonaktifkan');
  }

  const { pair, refreshExpiresAt } = signTokenPair(
    stored.user.id,
    stored.user.primaryRole as UserRole
  );

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: stored.user.id,
        tokenHash: hashToken(pair.refreshToken),
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt: refreshExpiresAt,
      },
    }),
  ]);

  return pair;
}

export async function logout(rawRefreshToken?: string): Promise<void> {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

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

export async function updateMyAvatar(
  userId: string,
  avatarUrl: string,
  ip?: string
) {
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
