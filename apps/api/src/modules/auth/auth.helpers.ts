import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { AuthUserDto, UserRole } from '@mystiepi/shared';
import { env } from '../../config/env.js';

export interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: 'refresh';
  exp?: number;
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function toAuthUserDto(user: {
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

export function signTokenPair(userId: string, role: UserRole): {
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
