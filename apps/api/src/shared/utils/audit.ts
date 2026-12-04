import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

interface AuditInput {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function recordActivityLog(input: AuditInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: input.userId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        metadataJson: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (err) {
    // Audit logging failure must not silently crash a completed business action,
    // but must be surfaced to server logs for observability.
    console.error('[AuditLog Error]', err);
  }
}
