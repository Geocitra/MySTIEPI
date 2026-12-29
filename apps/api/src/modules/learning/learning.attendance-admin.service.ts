import type {
  BulkImportPresensiInput,
  ControlSesiAttendanceInput,
  PresensiStatus,
  UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertSesiLecturerOwnership } from './learning.shared.js';

export async function getSesiAttendanceRoster(
  sesiId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const sesi = await assertSesiLecturerOwnership(sesiId, actorUserId, actorRole);

  const [enrollments, presensis] = await Promise.all([
    prisma.enrollment.findMany({
      where: { kelasId: sesi.kelasId, status: 'approved' },
      select: {
        mahasiswa: {
          select: {
            id: true,
            nim: true,
            user: { select: { namaLengkap: true, email: true } },
          },
        },
      },
      orderBy: { mahasiswa: { nim: 'asc' } },
    }),
    prisma.presensi.findMany({
      where: { sesiId: sesi.id },
      select: {
        id: true,
        mahasiswaId: true,
        status: true,
        sumber: true,
        lateMinutes: true,
        latitude: true,
        longitude: true,
        locationAccuracyM: true,
        distanceFromCampusM: true,
        selfieUrl: true,
        overrideReason: true,
        recordedAt: true,
      },
    }),
  ]);

  const presensiMap = new Map(presensis.map((p) => [p.mahasiswaId, p]));
  let hadirCount = 0;
  let terlambatCount = 0;
  let izinCount = 0;
  let sakitCount = 0;
  let alphaCount = 0;

  const roster = enrollments.map((e) => {
    const p = presensiMap.get(e.mahasiswa.id) ?? null;
    if (p?.status === 'hadir') hadirCount++;
    else if (p?.status === 'terlambat') terlambatCount++;
    else if (p?.status === 'izin') izinCount++;
    else if (p?.status === 'sakit') sakitCount++;
    else if (p?.status === 'alpha') alphaCount++;
    return {
      mahasiswa_id: e.mahasiswa.id,
      nim: e.mahasiswa.nim,
      nama_lengkap: e.mahasiswa.user.namaLengkap,
      email: e.mahasiswa.user.email,
      presensi: p,
    };
  });

  const enrolledCount = enrollments.length;
  const countedPresent = hadirCount + terlambatCount + izinCount + sakitCount;
  const belumAbsenCount = Math.max(0, enrolledCount - countedPresent - alphaCount);
  const attendancePercent =
    enrolledCount > 0 ? Number(((countedPresent / enrolledCount) * 100).toFixed(2)) : 0;

  return {
    sesi: {
      id: sesi.id,
      kelasId: sesi.kelasId,
      pertemuanKe: sesi.pertemuanKe,
      judul: sesi.judul,
      deliveryMode: sesi.deliveryMode,
      unlockAt: sesi.unlockAt,
      lockAt: sesi.lockAt,
      attendancePin: sesi.attendancePin,
      bapSummary: sesi.bapSummary,
      bapRecordedAt: sesi.bapRecordedAt,
    },
    stats: {
      enrolled_count: enrolledCount,
      hadir_count: hadirCount,
      terlambat_count: terlambatCount,
      izin_count: izinCount,
      sakit_count: sakitCount,
      alpha_count: alphaCount,
      belum_absen_count: belumAbsenCount,
      attendance_percent: attendancePercent,
    },
    roster,
  };
}

export async function controlSesiAttendance(
  sesiId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: ControlSesiAttendanceInput,
  ip?: string
) {
  const sesi = await assertSesiLecturerOwnership(sesiId, actorUserId, actorRole);
  const now = new Date();

  if (input.action === 'open_now') {
    const updated = await prisma.sesiKuliah.update({
      where: { id: sesi.id },
      data: {
        unlockAt: now,
        lockAt: null,
        attendanceGateMode: 'scheduled_auto',
        attendancePin: input.pin ?? null,
      },
    });
    await recordActivityLog({
      userId: actorUserId,
      action: 'SESI_ATTENDANCE_OPENED',
      entityType: 'sesi_kuliahs',
      entityId: sesi.id,
      metadata: { hasPin: Boolean(input.pin) },
      ipAddress: ip,
    });
    return { sesi: updated, marked_alpha_count: 0 };
  }

  const updated = await prisma.sesiKuliah.update({
    where: { id: sesi.id },
    data: {
      lockAt: now,
      attendancePin: null,
    },
  });

  let markedAlphaCount = 0;
  if (input.mark_alpha) {
    const [enrollments, existing] = await Promise.all([
      prisma.enrollment.findMany({
        where: { kelasId: sesi.kelasId, status: 'approved' },
        select: { mahasiswaId: true },
      }),
      prisma.presensi.findMany({
        where: { sesiId: sesi.id },
        select: { mahasiswaId: true },
      }),
    ]);
    const existingSet = new Set(existing.map((e) => e.mahasiswaId));
    const missingIds = enrollments
      .map((e) => e.mahasiswaId)
      .filter((id) => !existingSet.has(id));

    if (missingIds.length > 0) {
      const created = await prisma.presensi.createMany({
        data: missingIds.map((mahasiswaId) => ({
          sesiId: sesi.id,
          mahasiswaId,
          status: 'alpha',
          sumber: 'manual_dosen',
          lateMinutes: 0,
        })),
        skipDuplicates: true,
      });
      markedAlphaCount = created.count;
    }
  }

  await recordActivityLog({
    userId: actorUserId,
    action: 'SESI_ATTENDANCE_CLOSED',
    entityType: 'sesi_kuliahs',
    entityId: sesi.id,
    metadata: { markAlpha: input.mark_alpha, markedAlphaCount },
    ipAddress: ip,
  });

  return { sesi: updated, marked_alpha_count: markedAlphaCount };
}

export async function bulkImportSesiPresensi(
  sesiId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: BulkImportPresensiInput,
  ip?: string
) {
  const sesi = await assertSesiLecturerOwnership(sesiId, actorUserId, actorRole);

  const approvedEnrollments = await prisma.enrollment.findMany({
    where: { kelasId: sesi.kelasId, status: 'approved' },
    select: {
      mahasiswa: { select: { id: true, nim: true } },
    },
  });
  const nimToMhsId = new Map(
    approvedEnrollments.map((e) => [e.mahasiswa.nim.trim().toLowerCase(), e.mahasiswa.id])
  );

  let importedCount = 0;
  const errors: Array<{ row_index: number; nim: string; reason: string }> = [];

  for (let i = 0; i < input.rows.length; i++) {
    const row = input.rows[i];
    const mhsId = nimToMhsId.get(row.nim.trim().toLowerCase());
    if (!mhsId) {
      errors.push({
        row_index: i + 1,
        nim: row.nim,
        reason: `NIM ${row.nim} tidak terdaftar aktif (KRS disetujui) di kelas ini`,
      });
      continue;
    }

    const lateMinutes = row.status === 'terlambat' ? row.late_minutes : 0;
    await prisma.presensi.upsert({
      where: {
        sesiId_mahasiswaId: {
          sesiId: sesi.id,
          mahasiswaId: mhsId,
        },
      },
      update: {
        status: row.status,
        sumber: 'manual_dosen',
        lateMinutes,
      },
      create: {
        sesiId: sesi.id,
        mahasiswaId: mhsId,
        status: row.status,
        sumber: 'manual_dosen',
        lateMinutes,
      },
    });
    importedCount++;
  }

  await recordActivityLog({
    userId: actorUserId,
    action: 'PRESENSI_BULK_IMPORTED',
    entityType: 'sesi_kuliahs',
    entityId: sesi.id,
    metadata: { total: input.rows.length, importedCount, errorCount: errors.length },
    ipAddress: ip,
  });

  return {
    total: input.rows.length,
    imported_count: importedCount,
    error_count: errors.length,
    errors,
  };
}


export async function getKelasAttendanceMatrix(kelasId: string) {
  const [policy, sessions, enrollments, presensis] = await Promise.all([
    prisma.academicPolicy.findFirst({
      where: { isDefault: true },
      select: { minAttendancePercent: true, lateToAlphaRatio: true },
    }),
    prisma.sesiKuliah.findMany({
      where: { kelasId, pertemuanKe: { gte: 1 } },
      select: { id: true, pertemuanKe: true, judul: true, deliveryMode: true, unlockAt: true },
      orderBy: { pertemuanKe: 'asc' },
    }),
    prisma.enrollment.findMany({
      where: { kelasId, status: 'approved' },
      select: {
        mahasiswa: {
          select: {
            id: true,
            nim: true,
            user: { select: { namaLengkap: true } },
          },
        },
      },
      orderBy: { mahasiswa: { nim: 'asc' } },
    }),
    prisma.presensi.findMany({
      where: { sesi: { kelasId, pertemuanKe: { gte: 1 } } },
      select: { sesiId: true, mahasiswaId: true, status: true },
    }),
  ]);

  const nowMs = Date.now();
  const minThreshold = policy?.minAttendancePercent ?? 75;
  const lateToAlphaRatio = policy?.lateToAlphaRatio ?? 0;
  const totalSesi = sessions.length;
  const runningSessions = sessions.filter((s) => !s.unlockAt || s.unlockAt.getTime() <= nowMs);
  const runningSesiIds = new Set(runningSessions.map((s) => s.id));
  const runningSesiCount = runningSessions.length;

  const statusLookup = new Map<string, PresensiStatus>();
  for (const p of presensis) {
    statusLookup.set(`${p.mahasiswaId}:${p.sesiId}`, p.status as PresensiStatus);
  }

  let totalPctSum = 0;
  let belowThresholdCount = 0;

  const students = enrollments.map((e) => {
    const mhs = e.mahasiswa;
    const bySesi: Record<string, PresensiStatus | null> = {};
    let hadirCount = 0;
    let terlambatCount = 0;
    let izinSakitCount = 0;
    let alphaCount = 0;
    let belumAbsenCount = 0;
    let runningPresentCount = 0;

    for (const s of sessions) {
      const st = statusLookup.get(`${mhs.id}:${s.id}`) ?? null;
      bySesi[s.id] = st;
      if (st === 'hadir') hadirCount++;
      else if (st === 'terlambat') terlambatCount++;
      else if (st === 'izin' || st === 'sakit') izinSakitCount++;
      else if (st === 'alpha') alphaCount++;
      else belumAbsenCount++;

      if (runningSesiIds.has(s.id) && (st === 'hadir' || st === 'terlambat' || st === 'izin' || st === 'sakit')) {
        runningPresentCount++;
      }
    }

    const latePenaltyAlpha =
      lateToAlphaRatio > 0 ? Math.floor(terlambatCount / lateToAlphaRatio) : 0;
    const countedPresent = Math.max(
      0,
      hadirCount + terlambatCount + izinSakitCount - latePenaltyAlpha
    );
    const effectiveRunningPresent = Math.max(0, runningPresentCount - latePenaltyAlpha);
    const attendancePercent =
      totalSesi > 0 ? Number(((countedPresent / totalSesi) * 100).toFixed(2)) : 100;
    const runningAttendancePercent =
      runningSesiCount > 0
        ? Number(((effectiveRunningPresent / runningSesiCount) * 100).toFixed(2))
        : 100;
    const eligibleUas = runningSesiCount === 0 || runningAttendancePercent >= minThreshold;

    totalPctSum += runningAttendancePercent;
    if (!eligibleUas && runningSesiCount > 0) belowThresholdCount++;

    return {
      mahasiswa_id: mhs.id,
      nim: mhs.nim,
      nama_lengkap: mhs.user.namaLengkap,
      hadir_count: hadirCount,
      terlambat_count: terlambatCount,
      izin_sakit_count: izinSakitCount,
      alpha_count: alphaCount,
      belum_absen_count: belumAbsenCount,
      attendance_percent: attendancePercent,
      running_attendance_percent: runningAttendancePercent,
      eligible_uas: eligibleUas,
      by_sesi: bySesi,
    };
  });

  const avgAttendancePercent =
    students.length > 0 ? Number((totalPctSum / students.length).toFixed(2)) : 0;

  return {
    min_attendance_percent: minThreshold,
    late_to_alpha_ratio: lateToAlphaRatio,
    sessions: sessions.map((s) => ({
      id: s.id,
      pertemuan_ke: s.pertemuanKe,
      judul: s.judul,
      delivery_mode: s.deliveryMode,
    })),
    class_summary: {
      enrolled_count: students.length,
      total_sesi: totalSesi,
      running_sesi: runningSesiCount,
      avg_attendance_percent: avgAttendancePercent,
      below_threshold_count: belowThresholdCount,
    },
    students,
  };
}

export async function listAdminRescheduledSessions() {
  return prisma.sesiKuliah.findMany({
    where: { isRescheduled: true },
    orderBy: { rescheduledAt: 'desc' },
    take: 50,
    select: {
      id: true,
      kelasId: true,
      pertemuanKe: true,
      judul: true,
      deliveryMode: true,
      originalUnlockAt: true,
      unlockAt: true,
      lockAt: true,
      rescheduledAt: true,
      rescheduleReason: true,
      kelas: {
        select: {
          namaKelas: true,
          mataKuliah: { select: { kodeMk: true, namaMk: true } },
          dosen: { select: { nidn: true, user: { select: { namaLengkap: true } } } },
        },
      },
    },
  });
}

