import crypto from 'node:crypto';
import { AccessToken } from 'livekit-server-sdk';
import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type CreateLiveSessionInput,
  type EndLiveSessionInput,
  type UserRole,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { evaluateAttendanceWindow } from '../learning/learning.service.js';

export async function listLiveSessionsByKelas(kelasId: string) {
  return prisma.liveSession.findMany({
    where: { kelasId },
    orderBy: { scheduledAt: 'desc' },
  });
}

export async function createLiveSession(
  kelasId: string,
  input: CreateLiveSessionInput,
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

  const roomName = `mystiepi-${kelasId.slice(0, 8)}-${crypto.randomUUID().slice(0, 8)}`;

  const session = await prisma.liveSession.create({
    data: {
      kelasId,
      sesiId: input.sesi_id ?? null,
      judul: input.judul,
      roomName,
      scheduledAt: input.scheduled_at,
      externalJoinUrl: input.external_join_url ?? null,
      status: 'scheduled',
      createdById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'LIVE_SESSION_CREATED',
    entityType: 'live_sessions',
    entityId: session.id,
    ipAddress: ip,
  });

  return session;
}

export async function joinLiveSession(
  sessionId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const session = await prisma.liveSession.findUnique({
    where: { id: sessionId },
    include: {
      kelas: {
        select: { id: true, dosen: { select: { userId: true } } },
      },
    },
  });

  if (!session) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Live session tidak ditemukan');
  }

  if (session.status === 'ended' || session.status === 'cancelled') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Live session berstatus '${session.status}' dan tidak dapat dimasuki`
    );
  }

  let isHost = false;

  if (hasAnyRole(actorRole, ROLE_GROUPS.ACADEMIC_ADMIN)) {
    isHost = true;
  } else if (actorRole === 'dosen') {
    if (session.kelas.dosen.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
    }
    isHost = true;
  } else if (actorRole === 'mahasiswa') {
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true },
    });
    if (!mhs) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
    }
    const enrolled = await prisma.enrollment.findUnique({
      where: { mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId: session.kelas.id } },
      select: {
        status: true,
        ikutTuton: true,
        tutonActivatedAt: true,
        tataTertibAcceptedAt: true,
      },
    });
    if (!enrolled || enrolled.status !== 'approved') {
      throw new AppError(
        403,
        ERROR_CODES.ENROLLMENT_REQUIRED,
        'Anda tidak terdaftar aktif pada kelas ini'
      );
    }

    // Auto-record attendance idempotently only if LiveSession is linked to an open SesiKuliah and Tuton gates are met
    if (session.sesiId) {
      const [sesi, policy] = await Promise.all([
        prisma.sesiKuliah.findUnique({
          where: { id: session.sesiId },
          select: { deliveryMode: true, unlockAt: true, lockAt: true },
        }),
        prisma.academicPolicy.findFirst({
          where: { isDefault: true },
          select: {
            attendanceOpenBeforeMin: true,
            attendanceToleranceMin: true,
            requireTutonActivation: true,
          },
        }),
      ]);
      const evalWin = sesi
        ? evaluateAttendanceWindow({
            now: new Date(),
            deliveryMode: sesi.deliveryMode,
            unlockAt: sesi.unlockAt,
            lockAt: sesi.lockAt,
            openBeforeMin: policy?.attendanceOpenBeforeMin ?? 15,
            toleranceMin: policy?.attendanceToleranceMin ?? 15,
          })
        : null;
      const tutonGateOk =
        sesi?.deliveryMode !== 'ONLINE_ASYNC' ||
        !policy?.requireTutonActivation ||
        (enrolled.ikutTuton &&
          Boolean(enrolled.tutonActivatedAt) &&
          Boolean(enrolled.tataTertibAcceptedAt));
      const windowOpen = evalWin?.state !== 'not_open' && evalWin?.state !== 'closed';

      if (sesi && tutonGateOk && windowOpen && evalWin) {
        await prisma.presensi.upsert({
          where: { sesiId_mahasiswaId: { sesiId: session.sesiId, mahasiswaId: mhs.id } },
          update: {},
          create: {
            sesiId: session.sesiId,
            mahasiswaId: mhs.id,
            status: evalWin.status,
            sumber: 'live_session',
            lateMinutes: evalWin.lateMinutes,
          },
        });
      }
    }
  } else {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses live session ditolak');
  }

  if (isHost && session.status === 'scheduled') {
    await prisma.liveSession.update({
      where: { id: session.id },
      data: { status: 'live', startedAt: new Date() },
    });
  }

  const hasLiveKit = Boolean(env.LIVEKIT_API_KEY && env.LIVEKIT_API_SECRET && env.LIVEKIT_URL);

  if (!hasLiveKit && !session.externalJoinUrl) {
    throw new AppError(
      503,
      ERROR_CODES.INTERNAL_ERROR,
      'Konfigurasi LiveKit server belum tersedia dan tautan meeting eksternal belum diatur dosen'
    );
  }

  let token: string | null = null;
  if (hasLiveKit && env.LIVEKIT_API_KEY && env.LIVEKIT_API_SECRET) {
    const user = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { namaLengkap: true },
    });

    const at = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
      identity: actorUserId,
      name: user?.namaLengkap ?? 'Peserta',
      ttl: '4h',
    });
    at.addGrant({
      roomJoin: true,
      room: session.roomName,
      canPublish: true,
      canSubscribe: true,
      roomAdmin: isHost,
    });

    token = await at.toJwt();
  }

  await recordActivityLog({
    userId: actorUserId,
    action: 'LIVE_SESSION_JOINED',
    entityType: 'live_sessions',
    entityId: session.id,
    ipAddress: ip,
  });

  return {
    mode: hasLiveKit ? ('livekit' as const) : ('external' as const),
    livekit_url: hasLiveKit ? env.LIVEKIT_URL : null,
    room_name: session.roomName,
    token,
    external_join_url: session.externalJoinUrl,
    is_host: isHost,
  };
}

export async function endLiveSession(
  sessionId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: EndLiveSessionInput,
  ip?: string
) {
  const session = await prisma.liveSession.findUnique({
    where: { id: sessionId },
    include: { kelas: { select: { dosen: { select: { userId: true } } } } },
  });
  if (!session) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Live session tidak ditemukan');
  }

  if (actorRole === 'dosen' && session.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  const updated = await prisma.liveSession.update({
    where: { id: sessionId },
    data: {
      status: 'ended',
      endedAt: new Date(),
      recordingUrl: input.recording_url ?? session.recordingUrl,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'LIVE_SESSION_ENDED',
    entityType: 'live_sessions',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}
