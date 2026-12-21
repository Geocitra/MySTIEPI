import crypto from 'node:crypto';
import { ERROR_CODES } from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';

interface IssuedSsoEntry {
  userId: string;
  expiresAt: number;
}

const SSO_TTL_MS = 60_000;
const MAX_CLOCK_SKEW_SEC = 60;
const ssoCodeStore = new Map<string, IssuedSsoEntry>();

function pruneExpiredCodes(now: number): void {
  for (const [key, entry] of ssoCodeStore.entries()) {
    if (entry.expiresAt <= now) {
      ssoCodeStore.delete(key);
    }
  }
}

function getSsoSharedSecret(): string {
  const secret = env.MYSTIEPI_SSO_SHARED_SECRET ?? env.EXTERNAL_SYNC_SECRET;
  if (!secret) {
    throw new AppError(
      503,
      ERROR_CODES.INTERNAL_ERROR,
      'SSO bridge belum dikonfigurasi (MYSTIEPI_SSO_SHARED_SECRET kosong)'
    );
  }
  return secret;
}

export function issueSsoCode(userId: string): { code: string; expiresInSeconds: number } {
  const now = Date.now();
  pruneExpiredCodes(now);
  const code = crypto.randomBytes(24).toString('hex');
  ssoCodeStore.set(code, { userId, expiresAt: now + SSO_TTL_MS });
  return { code, expiresInSeconds: 60 };
}

export async function verifySsoCode(
  code: string,
  timestampHeader: string | undefined,
  signatureHeader: string | undefined
) {
  const secret = getSsoSharedSecret();

  if (!timestampHeader || !signatureHeader) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Header tanda tangan layanan tidak lengkap');
  }

  const tsSec = Number(timestampHeader);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > MAX_CLOCK_SKEW_SEC) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Timestamp SSO kedaluwarsa');
  }

  const rawBody = JSON.stringify({ code });
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const providedBuf = Buffer.from(signatureHeader, 'utf8');
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Tanda tangan HMAC SSO tidak valid');
  }

  const entry = ssoCodeStore.get(code);
  // Single-use: delete immediately before any await
  ssoCodeStore.delete(code);

  if (!entry || entry.expiresAt <= Date.now()) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Kode SSO tidak valid atau sudah kedaluwarsa');
  }

  const user = await prisma.user.findUnique({
    where: { id: entry.userId },
    include: {
      mahasiswaProfile: {
        include: {
          prodi: { select: { namaProdi: true } },
        },
      },
    },
  });

  if (!user || !user.isActive) {
    throw new AppError(403, ERROR_CODES.ACCOUNT_INACTIVE, 'Akun pengguna tidak aktif');
  }

  return {
    externalUserId: user.id,
    nim: user.mahasiswaProfile?.nim ?? null,
    email: user.email,
    namaLengkap: user.namaLengkap,
    prodi: user.mahasiswaProfile?.prodi?.namaProdi ?? null,
    angkatan: user.mahasiswaProfile?.angkatan ?? null,
    primaryRole: user.primaryRole,
    isActive: user.isActive,
  };
}
