import {
  ERROR_CODES,
  type CreateDiscussionInput,
  type SendChatMessageInput,
  type SendPrivateChatInput,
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
  if (userRole === 'admin_akademik') return true;
  if (userRole === 'dosen') return discussion.kelas.dosen.userId === userId;
  if (userRole === 'mahasiswa') {
    const enrolled = await prisma.enrollment.findFirst({
      where: {
        kelasId: discussion.kelas.id,
        status: 'approved',
        mahasiswa: { userId },
      },
      select: { id: true },
    });
    return Boolean(enrolled);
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

export async function sendPrivateMessage(senderId: string, input: SendPrivateChatInput) {
  if (senderId === input.recipient_id) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Tidak dapat mengirim pesan ke diri sendiri');
  }

  const recipient = await prisma.user.findUnique({
    where: { id: input.recipient_id },
    select: { id: true, isActive: true },
  });
  if (!recipient || !recipient.isActive) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Penerima pesan tidak ditemukan atau non-aktif');
  }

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
  const roomKey = buildPrivateRoomKey(userId, peerId);
  return prisma.privateChatMessage.findMany({
    where: { roomKey },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });
}
