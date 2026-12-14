import { prisma } from '../../config/prisma.js';

export async function pruneExpiredRefreshTokens(now = new Date()): Promise<number> {
  const revokedCutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const result = await prisma.refreshToken.deleteMany({
    where: {
      OR: [{ expiresAt: { lt: now } }, { revokedAt: { lt: revokedCutoff } }],
    },
  });
  return result.count;
}
