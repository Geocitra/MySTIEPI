import {
  ERROR_CODES,
  type RescheduleSesiKuliahInput,
  type UpdateSesiKuliahInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertNoSesiScheduleConflict } from './learning.session.service.js';
import { assertSesiLecturerOwnership } from './learning.shared.js';

export async function updateSesiKuliah(
  sesiId: string,
  input: UpdateSesiKuliahInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await assertSesiLecturerOwnership(sesiId, actorUserId, actorRole);

  const nextMode = input.delivery_mode ?? existing.deliveryMode;
  const nextUnlock = input.unlock_at !== undefined ? input.unlock_at : existing.unlockAt;
  const nextLock = input.lock_at !== undefined ? input.lock_at : existing.lockAt;

  if (nextUnlock && nextLock && nextLock <= nextUnlock) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'lock_at harus lebih lambat dari unlock_at');
  }

  await assertNoSesiScheduleConflict({
    kelasId: existing.kelasId,
    excludeSesiId: sesiId,
    deliveryMode: nextMode,
    unlockAt: nextUnlock,
    lockAt: nextLock,
  });

  const updated = await prisma.sesiKuliah.update({
    where: { id: sesiId },
    data: {
      ...(input.judul !== undefined ? { judul: input.judul } : {}),
      ...(input.deskripsi !== undefined ? { deskripsi: input.deskripsi } : {}),
      ...(input.delivery_mode !== undefined ? { deliveryMode: input.delivery_mode } : {}),
      ...(input.attendance_gate_mode !== undefined
        ? { attendanceGateMode: input.attendance_gate_mode }
        : {}),
      ...(input.unlock_at !== undefined ? { unlockAt: input.unlock_at } : {}),
      ...(input.lock_at !== undefined ? { lockAt: input.lock_at } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SESI_UPDATED',
    entityType: 'sesi_kuliahs',
    entityId: sesiId,
    metadata: { kelasId: existing.kelasId, pertemuanKe: existing.pertemuanKe },
    ipAddress: ip,
  });

  return updated;
}

export async function deleteSesiKuliah(
  sesiId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await assertSesiLecturerOwnership(sesiId, actorUserId, actorRole);

  const [presensiCount, tugasCount, examCount, liveCount, messageCount, bahanAjarCount] =
    await Promise.all([
      prisma.presensi.count({ where: { sesiId } }),
      prisma.tugas.count({ where: { sesiId } }),
      prisma.exam.count({ where: { sesiId } }),
      prisma.liveSession.count({ where: { sesiId } }),
      prisma.chatMessage.count({ where: { discussion: { sesiId } } }),
      prisma.bahanAjar.count({ where: { sesiId } }),
    ]);

  const hasBap = existing.bapRecordedAt !== null || Boolean(existing.bapSummary?.trim());
  if (
    presensiCount > 0 ||
    tugasCount > 0 ||
    examCount > 0 ||
    liveCount > 0 ||
    messageCount > 0 ||
    bahanAjarCount > 0 ||
    hasBap
  ) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Sesi tidak dapat dihapus karena sudah memiliki BAP, bahan ajar, presensi, tugas, ujian, live session, atau pesan diskusi. Gunakan Edit Sesi atau Pindah Jadwal.'
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.discussion.deleteMany({ where: { sesiId } });
    await tx.sesiKuliah.delete({ where: { id: sesiId } });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SESI_DELETED',
    entityType: 'sesi_kuliahs',
    entityId: sesiId,
    metadata: { kelasId: existing.kelasId, pertemuanKe: existing.pertemuanKe },
    ipAddress: ip,
  });

  return { deleted_id: sesiId };
}

export async function rescheduleSesiKuliah(
  sesiId: string,
  input: RescheduleSesiKuliahInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await assertSesiLecturerOwnership(sesiId, actorUserId, actorRole);
  const now = new Date();
  const nextDeliveryMode =
    input.action === 'convert_async'
      ? 'ONLINE_ASYNC'
      : input.new_delivery_mode ?? existing.deliveryMode;

  if (input.action === 'move_schedule') {
    await assertNoSesiScheduleConflict({
      kelasId: existing.kelasId,
      excludeSesiId: sesiId,
      deliveryMode: nextDeliveryMode,
      unlockAt: input.new_unlock_at,
      lockAt: input.new_lock_at,
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    const originalUnlockAt = existing.originalUnlockAt ?? existing.unlockAt ?? now;
    const bapNote = `[Pindah Jadwal ${now.toLocaleString('id-ID')}] ${input.reason}`;
    const nextBapSummary = existing.bapSummary ? `${existing.bapSummary}\n${bapNote}` : bapNote;

    const updatedSesi = await tx.sesiKuliah.update({
      where: { id: sesiId },
      data: {
        originalUnlockAt,
        unlockAt: input.new_unlock_at,
        lockAt: input.new_lock_at,
        deliveryMode: nextDeliveryMode,
        attendanceGateMode: nextDeliveryMode === 'ONLINE_ASYNC' ? 'scheduled_auto' : 'lecturer_manual',
        isRescheduled: true,
        rescheduledAt: now,
        rescheduleReason: input.reason,
        bapSummary: nextBapSummary,
        bapRecordedAt: now,
      },
    });

    let clearedPresensiCount = 0;
    if (!input.preserve_present_records) {
      const del = await tx.presensi.deleteMany({ where: { sesiId } });
      clearedPresensiCount = del.count;
    } else if (input.reset_late_and_alpha) {
      const del = await tx.presensi.deleteMany({
        where: { sesiId, status: { in: ['alpha', 'terlambat'] } },
      });
      clearedPresensiCount = del.count;
    }

    const sessionLabel =
      existing.pertemuanKe === 0 ? 'Pendahuluan (Sesi 0)' : `Pertemuan ${existing.pertemuanKe}`;
    await tx.announcement.create({
      data: {
        kelasId: existing.kelasId,
        createdById: actorUserId,
        judul: `Perubahan Jadwal ${sessionLabel}: ${existing.judul}`,
        konten: `Jadwal ${sessionLabel} dipindahkan ke ${input.new_unlock_at.toLocaleString('id-ID')} s/d ${input.new_lock_at.toLocaleString('id-ID')} (${nextDeliveryMode}). Alasan: ${input.reason}`,
      },
    });

    return { sesi: updatedSesi, cleared_presensi_count: clearedPresensiCount };
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SESI_RESCHEDULED',
    entityType: 'sesi_kuliahs',
    entityId: sesiId,
    metadata: {
      kelasId: existing.kelasId,
      pertemuanKe: existing.pertemuanKe,
      action: input.action,
      reason: input.reason,
      newUnlockAt: input.new_unlock_at.toISOString(),
      newLockAt: input.new_lock_at.toISOString(),
      clearedPresensiCount: result.cleared_presensi_count,
    },
    ipAddress: ip,
  });

  return result;
}
