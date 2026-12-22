import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type CreateDiscussionInput,
  type SendChatMessageInput,
  type SendPrivateChatInput,
  type UpdateDiscussionInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export function buildPrivateRoomKey(userIdA: string, userIdB: string): string {
  return [userIdA, userIdB].sort().join(':');
}

export async function canAccessDiscussion(
  discussionId: string,
  userId: string,
  userRole: UserRole
): Promise<boolean> {
  const discussion = await prisma.discussion.findUnique({
    where: { id: discussionId },
    select: {
      id: true,
      kelas: {
        select: {
          id: true,
          dosen: { select: { userId: true } },
        },
      },
    },
  });

  if (!discussion) return false;
  if (hasAnyRole(userRole, ROLE_GROUPS.ACADEMIC_ADMIN)) return true;
  if (userRole === 'dosen') return discussion.kelas.dosen.userId === userId;
  if (userRole === 'mahasiswa') {
    const enrolled = await prisma.enrollment.findFirst({
      where: {
        kelasId: discussion.kelas.id,
        status: 'approved',
        ikutTuton: true,
        mahasiswa: { userId },
      },
      select: { id: true, tutonActivatedAt: true },
    });
    if (!enrolled) return false;

    if (!enrolled.tutonActivatedAt) {
      const policy = await prisma.academicPolicy.findFirst({
        where: { isDefault: true },
        select: { requireTutonActivation: true },
      });
      if (policy?.requireTutonActivation) {
        const asyncCount = await prisma.sesiKuliah.count({
          where: { kelasId: discussion.kelas.id, deliveryMode: 'ONLINE_ASYNC' },
        });
        if (asyncCount > 0) return false;
      }
    }
    return true;
  }
  return false;
}

export async function listDiscussionsByKelas(kelasId: string) {
  return prisma.discussion.findMany({
    where: { kelasId },
    orderBy: { createdAt: 'asc' },
  });
}

export async function createDiscussion(
  kelasId: string,
  input: CreateDiscussionInput,
  actorUserId: string,
  ip?: string
) {
  if (input.sesi_id) {
    const sesi = await prisma.sesiKuliah.findFirst({
      where: { id: input.sesi_id, kelasId },
      select: { id: true },
    });
    if (!sesi) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tidak ditemukan di kelas ini');
    }
  }

  const discussion = await prisma.discussion.create({
    data: {
      kelasId,
      sesiId: input.sesi_id ?? null,
      nama: input.nama,
      tipe: input.tipe,
      lockAt: input.lock_at ?? null,
      isGraded: input.is_graded ?? false,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'DISCUSSION_CREATED',
    entityType: 'discussions',
    entityId: discussion.id,
    ipAddress: ip,
  });

  return discussion;
}

export async function updateDiscussion(
  discussionId: string,
  input: UpdateDiscussionInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await prisma.discussion.findUnique({
    where: { id: discussionId },
    include: { kelas: { select: { dosen: { select: { userId: true } } } } },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Ruang diskusi tidak ditemukan');
  }
  if (actorRole === 'dosen' && existing.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu diskusi ini');
  }

  const updated = await prisma.discussion.update({
    where: { id: discussionId },
    data: {
      ...(input.nama !== undefined ? { nama: input.nama } : {}),
      ...(input.lock_at !== undefined ? { lockAt: input.lock_at } : {}),
      ...(input.is_graded !== undefined ? { isGraded: input.is_graded } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'DISCUSSION_UPDATED',
    entityType: 'discussions',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}

export async function listChatMessages(
  discussionId: string,
  userId: string,
  userRole: UserRole,
  limit = 50
) {
  const allowed = await canAccessDiscussion(discussionId, userId, userRole);
  if (!allowed) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak memiliki akses ke ruang diskusi ini');
  }

  return prisma.chatMessage.findMany({
    where: { discussionId },
    include: {
      sender: { select: { id: true, namaLengkap: true, avatarUrl: true, primaryRole: true } },
    },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });
}

export async function postChatMessage(
  discussionId: string,
  senderId: string,
  senderRole: UserRole,
  input: SendChatMessageInput
) {
  const allowed = await canAccessDiscussion(discussionId, senderId, senderRole);
  if (!allowed) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak memiliki akses ke ruang diskusi ini');
  }

  if (senderRole === 'mahasiswa') {
    const discussion = await prisma.discussion.findUnique({
      where: { id: discussionId },
      select: {
        id: true,
        kelasId: true,
        sesiId: true,
        tipe: true,
        lockAt: true,
        sesi: { select: { pertemuanKe: true } },
      },
    });
    if (!discussion) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Ruang diskusi tidak ditemukan');
    }
    if (discussion.lockAt && new Date() > discussion.lockAt) {
      throw new AppError(
        409,
        ERROR_CODES.DEADLINE_PASSED,
        'Forum diskusi telah terkunci karena melewati tenggat waktu'
      );
    }
    if (
      discussion.tipe === 'forum_sesi' &&
      discussion.sesiId &&
      (discussion.sesi?.pertemuanKe ?? 0) >= 1
    ) {
      const policy = await prisma.academicPolicy.findFirst({
        where: { isDefault: true },
        select: { enforceSessionAttendanceGate: true },
      });
      if (policy?.enforceSessionAttendanceGate) {
        const enrolled = await prisma.enrollment.findFirst({
          where: {
            kelasId: discussion.kelasId,
            status: 'approved',
            mahasiswa: { userId: senderId },
          },
          select: { mahasiswaId: true, tataTertibAcceptedAt: true },
        });
        if (!enrolled?.tataTertibAcceptedAt) {
          throw new AppError(
            403,
            ERROR_CODES.PREREQUISITE_NOT_MET,
            'Setujui Tata Tertib di Sesi Pendahuluan terlebih dahulu sebelum berdiskusi'
          );
        }
        const attended = await prisma.presensi.findFirst({
          where: {
            sesiId: discussion.sesiId,
            mahasiswaId: enrolled.mahasiswaId,
            status: { in: ['hadir', 'terlambat', 'izin', 'sakit'] },
          },
          select: { id: true },
        });
        if (!attended) {
          throw new AppError(
            403,
            ERROR_CODES.PREREQUISITE_NOT_MET,
            'Catat kehadiran sesi ini terlebih dahulu sebelum mengirim tanggapan di forum diskusi'
          );
        }
      }
    }
  }

  return prisma.chatMessage.create({
    data: {
      discussionId,
      senderId,
      message: input.message ?? null,
      attachmentUrl: input.attachment_url ?? null,
    },
    include: {
      sender: { select: { id: true, namaLengkap: true, avatarUrl: true, primaryRole: true } },
    },
  });
}

async function assertPrivateChatPermitted(senderId: string, peerId: string) {
  const [sender, recipient] = await Promise.all([
    prisma.user.findUnique({ where: { id: senderId }, select: { id: true, primaryRole: true, isActive: true } }),
    prisma.user.findUnique({ where: { id: peerId }, select: { id: true, primaryRole: true, isActive: true } }),
  ]);
  if (!recipient || !recipient.isActive) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Penerima pesan tidak ditemukan atau non-aktif');
  }

  const adminRoles = new Set<string>(['super_admin', 'admin_akademik', 'admin_academy']);
  if ((sender && adminRoles.has(sender.primaryRole)) || adminRoles.has(recipient.primaryRole)) {
    return;
  }

  // Check Dosen PA <-> Advisee relationship OR shared active/approved class (Lecturer <-> Student or Classmates)
  const [paRelation, sharedKelas] = await Promise.all([
    prisma.mahasiswaProfile.findFirst({
      where: {
        OR: [
          { userId: senderId, dosenPa: { userId: peerId } },
          { userId: peerId, dosenPa: { userId: senderId } },
        ],
      },
      select: { id: true },
    }),
    prisma.kelasKuliah.findFirst({
      where: {
        AND: [
          {
            OR: [
              { dosen: { userId: senderId } },
              { enrollments: { some: { status: 'approved', mahasiswa: { userId: senderId } } } },
            ],
          },
          {
            OR: [
              { dosen: { userId: peerId } },
              { enrollments: { some: { status: 'approved', mahasiswa: { userId: peerId } } } },
            ],
          },
        ],
      },
      select: { id: true },
    }),
  ]);

  if (!paRelation && !sharedKelas) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Pesan privat hanya diizinkan antara mahasiswa, dosen pengampu/PA sekelas, atau admin akademik'
    );
  }
}

export async function sendPrivateMessage(senderId: string, input: SendPrivateChatInput) {
  if (senderId === input.recipient_id) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Tidak dapat mengirim pesan ke diri sendiri');
  }

  await assertPrivateChatPermitted(senderId, input.recipient_id);

  const roomKey = buildPrivateRoomKey(senderId, input.recipient_id);

  return prisma.privateChatMessage.create({
    data: {
      senderId,
      recipientId: input.recipient_id,
      roomKey,
      message: input.message,
    },
    include: {
      sender: { select: { id: true, namaLengkap: true, primaryRole: true } },
    },
  });
}

export async function listPrivateMessages(userId: string, peerId: string) {
  if (userId !== peerId) {
    await assertPrivateChatPermitted(userId, peerId);
  }
  const roomKey = buildPrivateRoomKey(userId, peerId);
  return prisma.privateChatMessage.findMany({
    where: { roomKey },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });
}
