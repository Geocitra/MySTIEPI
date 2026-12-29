import {
  ERROR_CODES,
  type PresensiSource,
  type PresensiStatus,
  type RecordPresensiInput,
  type SaveBapInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import {
  assertSesiLecturerOwnership,
  calculateDistanceMeters,
  evaluateAttendanceWindow,
} from './learning.shared.js';

export async function recordPresensi(
  kelasId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: RecordPresensiInput,
  ip?: string
) {
  const [sesi, policy] = await Promise.all([
    prisma.sesiKuliah.findFirst({
      where: { id: input.sesi_id, kelasId },
      select: {
        id: true,
        deliveryMode: true,
        attendanceGateMode: true,
        unlockAt: true,
        lockAt: true,
        attendancePin: true,
      },
    }),
    prisma.academicPolicy.findFirst({
      where: { isDefault: true },
      select: {
        attendanceOpenBeforeMin: true,
        attendanceToleranceMin: true,
        requireAttendanceSelfie: true,
        requireAttendanceLocation: true,
        campusLatitude: true,
        campusLongitude: true,
        campusRadiusM: true,
      },
    }),
  ]);
  if (!sesi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tidak ditemukan di kelas ini');
  }

  let targetMahasiswaId = input.mahasiswa_id;
  let status: PresensiStatus = input.status;
  let sumber: PresensiSource = input.sumber;
  let lateMinutes = 0;
  let distanceFromCampusM: number | null = null;

  if (actorRole === 'mahasiswa') {
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true },
    });
    if (!mhs) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
    targetMahasiswaId = mhs.id;

    const evalWin = evaluateAttendanceWindow({
      now: new Date(),
      deliveryMode: sesi.deliveryMode,
      attendanceGateMode: sesi.attendanceGateMode,
      unlockAt: sesi.unlockAt,
      lockAt: sesi.lockAt,
      openBeforeMin: policy?.attendanceOpenBeforeMin ?? 15,
      toleranceMin: policy?.attendanceToleranceMin ?? 15,
    });

    if (evalWin.state === 'not_open') {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Presensi sesi belum dibuka. Silakan tunggu hingga jadwal sesi dimulai.'
      );
    }
    if (evalWin.state === 'closed') {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Waktu presensi sesi sudah ditutup. Silakan ajukan dispensasi kehadiran ke dosen.'
      );
    }
    if (sesi.attendancePin) {
      const submittedPin = input.pin?.trim().toUpperCase() ?? '';
      if (submittedPin !== sesi.attendancePin.toUpperCase()) {
        throw new AppError(
          400,
          ERROR_CODES.VALIDATION_ERROR,
          'PIN presensi tidak sesuai. Masukkan PIN yang dibagikan dosen.'
        );
      }
    }

    const hasCoords = input.latitude !== undefined && input.longitude !== undefined;
    if (policy?.requireAttendanceLocation && !hasCoords) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Koordinat lokasi GPS wajib diaktifkan untuk mencatat presensi.'
      );
    }
    if (policy?.requireAttendanceSelfie && !input.selfie_url) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Bukti foto selfie wajib diunggah untuk mencatat presensi.'
      );
    }
    if (
      hasCoords &&
      policy?.campusLatitude !== null &&
      policy?.campusLatitude !== undefined &&
      policy?.campusLongitude !== null &&
      policy?.campusLongitude !== undefined
    ) {
      distanceFromCampusM = calculateDistanceMeters(
        input.latitude!,
        input.longitude!,
        policy.campusLatitude,
        policy.campusLongitude
      );
      if (
        sesi.deliveryMode === 'OFFLINE_CAMPUS' &&
        policy.requireAttendanceLocation &&
        distanceFromCampusM > (policy.campusRadiusM ?? 250)
      ) {
        throw new AppError(
          400,
          ERROR_CODES.VALIDATION_ERROR,
          `Lokasi Anda berjarak ${distanceFromCampusM} m dari kampus (maksimal ${policy.campusRadiusM ?? 250} m untuk kuliah tatap muka).`
        );
      }
    }

    status = evalWin.status;
    lateMinutes = evalWin.lateMinutes;
    if (sumber === 'manual_dosen' || sumber === 'dispensasi') {
      sumber = 'akses_materi';
    }
  } else if (!targetMahasiswaId) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'mahasiswa_id wajib diisi oleh dosen/admin');
  }

  const activeEnrollment = await prisma.enrollment.findUnique({
    where: {
      mahasiswaId_kelasId: {
        mahasiswaId: targetMahasiswaId,
        kelasId,
      },
    },
    select: { status: true },
  });
  if (!activeEnrollment || activeEnrollment.status !== 'approved') {
    throw new AppError(
      403,
      ERROR_CODES.ENROLLMENT_REQUIRED,
      'Mahasiswa belum terdaftar aktif (KRS disetujui) pada kelas ini'
    );
  }

  const overrideMeta =
    actorRole === 'mahasiswa'
      ? {}
      : {
          overrideReason: input.override_reason ?? null,
          overriddenById: actorUserId,
        };

  const presensi = await prisma.presensi.upsert({
    where: {
      sesiId_mahasiswaId: {
        sesiId: sesi.id,
        mahasiswaId: targetMahasiswaId,
      },
    },
    update: actorRole === 'mahasiswa' ? {} : { status, sumber, lateMinutes, ...overrideMeta },
    create: {
      sesiId: sesi.id,
      mahasiswaId: targetMahasiswaId,
      status,
      sumber,
      lateMinutes,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      locationAccuracyM: input.location_accuracy_m ?? null,
      distanceFromCampusM,
      selfieUrl: input.selfie_url ?? null,
      ...overrideMeta,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PRESENSI_RECORDED',
    entityType: 'presensis',
    entityId: presensi.id,
    metadata: {
      status: presensi.status,
      sumber: presensi.sumber,
      lateMinutes: presensi.lateMinutes,
      ...(input.override_reason ? { overrideReason: input.override_reason } : {}),
    },
    ipAddress: ip,
  });

  return presensi;
}


export async function autoMarkAlphaForExpiredSessions(kelasId?: string): Promise<number> {
  const now = new Date();
  const expiredSessions = await prisma.sesiKuliah.findMany({
    where: {
      lockAt: { lt: now },
      pertemuanKe: { gte: 1 },
      attendanceGateMode: { not: 'lecturer_manual' },
      ...(kelasId ? { kelasId } : {}),
    },
    select: { id: true, kelasId: true },
  });

  let totalMarked = 0;
  for (const sesi of expiredSessions) {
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
          sumber: 'system_auto',
          lateMinutes: 0,
        })),
        skipDuplicates: true,
      });
      totalMarked += created.count;
    }
  }

  return totalMarked;
}

export async function getMyPresensiSummary(kelasId: string, actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  await autoMarkAlphaForExpiredSessions(kelasId);

  const [sessions, records, policy] = await Promise.all([
    prisma.sesiKuliah.findMany({
      where: { kelasId, pertemuanKe: { gte: 1 } },
      select: { id: true, unlockAt: true },
    }),
    prisma.presensi.findMany({
      where: { mahasiswaId: mhs.id, sesi: { kelasId, pertemuanKe: { gte: 1 } } },
      include: {
        sesi: { select: { pertemuanKe: true, judul: true } },
      },
      orderBy: { sesi: { pertemuanKe: 'asc' } },
    }),
    prisma.academicPolicy.findFirst({
      where: { isDefault: true },
      select: {
        minAttendancePercent: true,
        attendanceOpenBeforeMin: true,
        attendanceToleranceMin: true,
        requireAttendanceSelfie: true,
        requireAttendanceLocation: true,
        campusLatitude: true,
        campusLongitude: true,
        campusRadiusM: true,
      },
    }),
  ]);

  const nowMs = Date.now();
  const totalSesi = sessions.length;
  const runningSesiIds = new Set(
    sessions.filter((s) => !s.unlockAt || s.unlockAt.getTime() <= nowMs).map((s) => s.id)
  );
  const runningSesiCount = runningSesiIds.size;

  const isAttendedStatus = (status: string) =>
    status === 'hadir' || status === 'terlambat' || status === 'izin' || status === 'sakit';

  const hadirCount = records.filter((r) => r.status === 'hadir').length;
  const terlambatCount = records.filter((r) => r.status === 'terlambat').length;
  const izinSakitCount = records.filter((r) => r.status === 'izin' || r.status === 'sakit').length;
  const attendedRunningCount = records.filter(
    (r) => runningSesiIds.has(r.sesiId) && isAttendedStatus(r.status)
  ).length;
  const attendancePercent =
    totalSesi > 0
      ? Number((((hadirCount + terlambatCount + izinSakitCount) / totalSesi) * 100).toFixed(2))
      : 0;
  const runningAttendancePercent =
    runningSesiCount > 0 ? Number(((attendedRunningCount / runningSesiCount) * 100).toFixed(2)) : 100;

  return {
    kelas_id: kelasId,
    total_sesi: totalSesi,
    running_sesi_count: runningSesiCount,
    attended_running_count: attendedRunningCount,
    hadir_count: hadirCount,
    terlambat_count: terlambatCount,
    izin_sakit_count: izinSakitCount,
    attendance_percent: attendancePercent,
    running_attendance_percent: runningAttendancePercent,
    policy: {
      min_attendance_percent: policy?.minAttendancePercent ?? 75,
      attendance_open_before_min: policy?.attendanceOpenBeforeMin ?? 15,
      attendance_tolerance_min: policy?.attendanceToleranceMin ?? 15,
      require_attendance_selfie: Boolean(policy?.requireAttendanceSelfie),
      require_attendance_location: Boolean(policy?.requireAttendanceLocation),
      campus_latitude: policy?.campusLatitude ?? null,
      campus_longitude: policy?.campusLongitude ?? null,
      campus_radius_m: policy?.campusRadiusM ?? 250,
    },
    records,
  };
}


export async function saveSesiBap(
  sesiId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: SaveBapInput,
  ip?: string
) {
  const sesi = await assertSesiLecturerOwnership(sesiId, actorUserId, actorRole);
  const updated = await prisma.sesiKuliah.update({
    where: { id: sesi.id },
    data: {
      bapSummary: input.bap_summary,
      bapRecordedAt: new Date(),
    },
  });
  await recordActivityLog({
    userId: actorUserId,
    action: 'BAP_RECORDED',
    entityType: 'sesi_kuliahs',
    entityId: sesi.id,
    metadata: { pertemuanKe: sesi.pertemuanKe },
    ipAddress: ip,
  });
  return updated;
}


export async function getAdminBapRecap() {
  const classes = await prisma.kelasKuliah.findMany({
    where: { isActive: true },
    select: {
      id: true,
      namaKelas: true,
      mataKuliah: { select: { kodeMk: true, namaMk: true } },
      dosen: { select: { nidn: true, user: { select: { namaLengkap: true } } } },
      sesiKuliahs: {
        select: {
          id: true,
          pertemuanKe: true,
          judul: true,
          deliveryMode: true,
          bapSummary: true,
          bapRecordedAt: true,
          _count: { select: { presensis: true } },
        },
        orderBy: { pertemuanKe: 'asc' },
      },
      _count: { select: { enrollments: { where: { status: 'approved' } } } },
    },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });

  return classes.map((c) => {
    const totalSesi = c.sesiKuliahs.length;
    const bapFilledCount = c.sesiKuliahs.filter((s) => Boolean(s.bapSummary)).length;
    const latestBap = c.sesiKuliahs
      .filter((s) => Boolean(s.bapRecordedAt))
      .sort(
        (a, b) =>
          new Date(b.bapRecordedAt!).getTime() - new Date(a.bapRecordedAt!).getTime()
      )[0];
    return {
      kelas_id: c.id,
      kode_mk: c.mataKuliah.kodeMk,
      nama_mk: c.mataKuliah.namaMk,
      nama_kelas: c.namaKelas,
      dosen_nama: c.dosen.user.namaLengkap,
      dosen_nidn: c.dosen.nidn,
      enrolled_count: c._count.enrollments,
      total_sesi: totalSesi,
      bap_filled_count: bapFilledCount,
      latest_bap: latestBap
        ? {
            pertemuan_ke: latestBap.pertemuanKe,
            judul: latestBap.judul,
            bap_summary: latestBap.bapSummary,
            bap_recorded_at: latestBap.bapRecordedAt,
          }
        : null,
    };
  });
}

