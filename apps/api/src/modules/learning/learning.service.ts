import {
  ERROR_CODES,
  type ControlSesiAttendanceInput,
  type CreateBahanAjarInput,
  type CreateSesiKuliahInput,
  type CreateTugasInput,
  type GradeTugasInput,
  type PresensiSource,
  type PresensiStatus,
  type RecordPresensiInput,
  type SaveBapInput,
  type SubmissionStatus,
  type SubmitTugasInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

const UPLOAD_GRACE_MS = 2 * 60 * 1000;

export type AttendanceWindowState =
  | 'unscheduled'
  | 'not_open'
  | 'open_ontime'
  | 'open_late'
  | 'closed';

export interface AttendanceWindowEvaluation {
  state: AttendanceWindowState;
  status: 'hadir' | 'terlambat';
  lateMinutes: number;
  opensAt: Date | null;
  lateAfterAt: Date | null;
  closesAt: Date | null;
}

export function evaluateAttendanceWindow(params: {
  now: Date;
  deliveryMode: 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
  unlockAt: Date | null;
  lockAt: Date | null;
  openBeforeMin: number;
  toleranceMin: number;
}): AttendanceWindowEvaluation {
  const { now, deliveryMode, unlockAt, lockAt, openBeforeMin, toleranceMin } = params;
  if (!unlockAt && !lockAt) {
    return {
      state: 'unscheduled',
      status: 'hadir',
      lateMinutes: 0,
      opensAt: null,
      lateAfterAt: null,
      closesAt: null,
    };
  }

  const isScheduledSync = deliveryMode !== 'ONLINE_ASYNC';
  const opensAt = unlockAt
    ? new Date(unlockAt.getTime() - (isScheduledSync ? openBeforeMin * 60 * 1000 : 0))
    : null;
  const lateAfterAt =
    unlockAt && isScheduledSync ? new Date(unlockAt.getTime() + toleranceMin * 60 * 1000) : null;

  if (opensAt && now.getTime() < opensAt.getTime()) {
    return {
      state: 'not_open',
      status: 'hadir',
      lateMinutes: 0,
      opensAt,
      lateAfterAt,
      closesAt: lockAt,
    };
  }

  if (lockAt && now.getTime() > lockAt.getTime()) {
    return {
      state: 'closed',
      status: 'hadir',
      lateMinutes: 0,
      opensAt,
      lateAfterAt,
      closesAt: lockAt,
    };
  }

  if (lateAfterAt && unlockAt && now.getTime() > lateAfterAt.getTime()) {
    const lateMinutes = Math.max(1, Math.ceil((now.getTime() - unlockAt.getTime()) / 60_000));
    return {
      state: 'open_late',
      status: 'terlambat',
      lateMinutes,
      opensAt,
      lateAfterAt,
      closesAt: lockAt,
    };
  }

  return {
    state: 'open_ontime',
    status: 'hadir',
    lateMinutes: 0,
    opensAt,
    lateAfterAt,
    closesAt: lockAt,
  };
}

export interface SubmissionTimingEvaluation {
  isLate: boolean;
  lateMinutes: number;
  penaltyPercent: number;
}

export function evaluateSubmissionTiming(params: {
  now: Date;
  deadlineAt: Date;
  hardCutoffAt: Date | null;
  allowLate: boolean;
  lateSubmissionMode: 'reject' | 'allow_penalty' | 'require_approval';
  latePenaltyPerDay: number;
  approvedExtendedDeadline: Date | null;
}): SubmissionTimingEvaluation {
  const {
    now,
    deadlineAt,
    hardCutoffAt,
    allowLate,
    lateSubmissionMode,
    latePenaltyPerDay,
    approvedExtendedDeadline,
  } = params;

  if (approvedExtendedDeadline && now.getTime() <= approvedExtendedDeadline.getTime()) {
    return { isLate: false, lateMinutes: 0, penaltyPercent: 0 };
  }

  if (now.getTime() <= deadlineAt.getTime() + UPLOAD_GRACE_MS) {
    return { isLate: false, lateMinutes: 0, penaltyPercent: 0 };
  }

  if (hardCutoffAt && now.getTime() > hardCutoffAt.getTime()) {
    throw new AppError(
      409,
      ERROR_CODES.DEADLINE_PASSED,
      'Batas akhir pengumpulan tugas telah ditutup permanen'
    );
  }

  if (!allowLate || lateSubmissionMode === 'reject') {
    throw new AppError(
      409,
      ERROR_CODES.DEADLINE_PASSED,
      'Batas waktu pengumpulan tugas telah lewat'
    );
  }

  if (lateSubmissionMode === 'require_approval') {
    throw new AppError(
      409,
      ERROR_CODES.DEADLINE_PASSED,
      'Tugas melewati batas waktu. Ajukan Izin/Dispensasi untuk perpanjangan deadline.'
    );
  }

  const lateMs = now.getTime() - deadlineAt.getTime();
  const lateMinutes = Math.max(1, Math.ceil(lateMs / 60000));
  const lateDays = Math.max(1, Math.ceil(lateMinutes / 1440));
  const penaltyPercent = Math.min(100, lateDays * latePenaltyPerDay);

  return {
    isLate: true,
    lateMinutes,
    penaltyPercent,
  };
}

const VALID_SUBMISSION_TRANSITIONS: Record<SubmissionStatus, readonly SubmissionStatus[]> = {
  submitted: ['graded', 'revision_needed'],
  revision_needed: ['submitted', 'graded'],
  graded: [],
};

export function assertValidSubmissionTransition(
  from: SubmissionStatus,
  to: SubmissionStatus
): void {
  const allowed = VALID_SUBMISSION_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Transisi status submission dari '${from}' ke '${to}' tidak diizinkan`
    );
  }
}

export async function listSesiByKelas(kelasId: string) {
  const rows = await prisma.sesiKuliah.findMany({
    where: { kelasId },
    include: {
      bahanAjars: {
        select: { id: true, judul: true, tipe: true, fileUrl: true, isLibraryMaster: true },
      },
      tugasList: {
        select: { id: true, judul: true, deadlineAt: true, allowLate: true },
      },
    },
    orderBy: { pertemuanKe: 'asc' },
  });

  return rows.map(({ attendancePin, ...rest }) => ({
    ...rest,
    requires_pin: Boolean(attendancePin),
  }));
}

export async function createSesiKuliah(
  kelasId: string,
  input: CreateSesiKuliahInput,
  actorUserId: string,
  ip?: string
) {
  const sesi = await prisma.sesiKuliah.create({
    data: {
      kelasId,
      pertemuanKe: input.pertemuan_ke,
      judul: input.judul,
      deskripsi: input.deskripsi ?? null,
      deliveryMode: input.delivery_mode,
      unlockAt: input.unlock_at ?? null,
      lockAt: input.lock_at ?? null,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SESI_CREATED',
    entityType: 'sesi_kuliahs',
    entityId: sesi.id,
    ipAddress: ip,
  });

  return sesi;
}

export async function listRbvBahanAjar(mataKuliahId?: string) {
  return prisma.bahanAjar.findMany({
    where: {
      isLibraryMaster: true,
      ...(mataKuliahId ? { mataKuliahId } : {}),
    },
    include: {
      mataKuliah: { select: { id: true, kodeMk: true, namaMk: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createBahanAjar(
  input: CreateBahanAjarInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const mk = await prisma.mataKuliah.findUnique({
    where: { id: input.mata_kuliah_id },
    select: { id: true },
  });
  if (!mk) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Mata kuliah tidak ditemukan');
  }

  if (input.sesi_id) {
    const sesi = await prisma.sesiKuliah.findUnique({
      where: { id: input.sesi_id },
      select: {
        id: true,
        kelas: { select: { mataKuliahId: true, dosen: { select: { userId: true } } } },
      },
    });
    if (!sesi) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tidak ditemukan');
    }
    if (actorRole === 'dosen' && sesi.kelas.dosen.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu sesi kelas ini');
    }
    if (sesi.kelas.mataKuliahId !== input.mata_kuliah_id) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Sesi kuliah tidak sesuai dengan mata kuliah yang dipilih'
      );
    }
  } else if (actorRole === 'dosen') {
    const teachesMk = await prisma.kelasKuliah.findFirst({
      where: { mataKuliahId: input.mata_kuliah_id, dosen: { userId: actorUserId } },
      select: { id: true },
    });
    if (!teachesMk) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Anda bukan dosen pengampu mata kuliah ini'
      );
    }
  }

  const bahan = await prisma.bahanAjar.create({
    data: {
      mataKuliahId: input.mata_kuliah_id,
      sesiId: input.sesi_id ?? null,
      judul: input.judul,
      tipe: input.tipe,
      fileUrl: input.file_url,
      isLibraryMaster: input.is_library_master,
      uploadedById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'BAHAN_AJAR_CREATED',
    entityType: 'bahan_ajars',
    entityId: bahan.id,
    ipAddress: ip,
  });

  return bahan;
}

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
        unlockAt: true,
        lockAt: true,
        attendancePin: true,
      },
    }),
    prisma.academicPolicy.findFirst({
      where: { isDefault: true },
      select: { attendanceOpenBeforeMin: true, attendanceToleranceMin: true },
    }),
  ]);
  if (!sesi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tidak ditemukan di kelas ini');
  }

  let targetMahasiswaId = input.mahasiswa_id;
  let status: PresensiStatus = input.status;
  let sumber: PresensiSource = input.sumber;
  let lateMinutes = 0;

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

    status = evalWin.status;
    lateMinutes = evalWin.lateMinutes;
    if (sumber === 'manual_dosen' || sumber === 'dispensasi') {
      sumber = 'akses_materi';
    }
  } else if (!targetMahasiswaId) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'mahasiswa_id wajib diisi oleh dosen/admin');
  }

  const presensi = await prisma.presensi.upsert({
    where: {
      sesiId_mahasiswaId: {
        sesiId: sesi.id,
        mahasiswaId: targetMahasiswaId,
      },
    },
    update: actorRole === 'mahasiswa' ? {} : { status, sumber, lateMinutes },
    create: {
      sesiId: sesi.id,
      mahasiswaId: targetMahasiswaId,
      status,
      sumber,
      lateMinutes,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PRESENSI_RECORDED',
    entityType: 'presensis',
    entityId: presensi.id,
    metadata: { status: presensi.status, sumber: presensi.sumber, lateMinutes: presensi.lateMinutes },
    ipAddress: ip,
  });

  return presensi;
}

export async function createTugas(
  kelasId: string,
  input: CreateTugasInput,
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

  const tugas = await prisma.tugas.create({
    data: {
      kelasId,
      sesiId: input.sesi_id ?? null,
      judul: input.judul,
      instruksi: input.instruksi,
      lampiranUrl: input.lampiran_url ?? null,
      deadlineAt: input.deadline_at,
      hardCutoffAt: input.hard_cutoff_at ?? null,
      allowLate: input.allow_late,
      maxFileMb: input.max_file_mb,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TUGAS_CREATED',
    entityType: 'tugas',
    entityId: tugas.id,
    ipAddress: ip,
  });

  return tugas;
}

export async function submitTugas(
  tugasId: string,
  actorUserId: string,
  input: SubmitTugasInput,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const tugas = await prisma.tugas.findUnique({
    where: { id: tugasId },
    select: {
      id: true,
      kelasId: true,
      deadlineAt: true,
      hardCutoffAt: true,
      allowLate: true,
    },
  });
  if (!tugas) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tugas tidak ditemukan');
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId: tugas.kelasId },
    },
    select: { status: true },
  });
  if (!enrollment || enrollment.status !== 'approved') {
    throw new AppError(
      403,
      ERROR_CODES.ENROLLMENT_REQUIRED,
      'Anda tidak terdaftar aktif pada kelas tugas ini'
    );
  }

  const existingSubmission = await prisma.tugasSubmission.findUnique({
    where: { tugasId_mahasiswaId: { tugasId: tugas.id, mahasiswaId: mhs.id } },
  });
  if (existingSubmission) {
    assertValidSubmissionTransition(
      existingSubmission.status as SubmissionStatus,
      'submitted'
    );
  }

  const [policy, approvedDispensasi] = await Promise.all([
    prisma.academicPolicy.findFirst({ where: { isDefault: true } }),
    prisma.izinDispensasi.findFirst({
      where: {
        mahasiswaId: mhs.id,
        kelasId: tugas.kelasId,
        targetType: 'tugas',
        targetId: tugas.id,
        status: 'approved',
        extendedDeadlineAt: { not: null },
      },
      orderBy: { extendedDeadlineAt: 'desc' },
    }),
  ]);

  const timing = evaluateSubmissionTiming({
    now: new Date(),
    deadlineAt: tugas.deadlineAt,
    hardCutoffAt: tugas.hardCutoffAt,
    allowLate: tugas.allowLate,
    lateSubmissionMode: policy?.lateSubmissionMode ?? 'require_approval',
    latePenaltyPerDay: policy?.latePenaltyPerDay ?? 10,
    approvedExtendedDeadline: approvedDispensasi?.extendedDeadlineAt ?? null,
  });

  const submission = await prisma.tugasSubmission.upsert({
    where: { tugasId_mahasiswaId: { tugasId: tugas.id, mahasiswaId: mhs.id } },
    update: {
      fileUrl: input.file_url,
      fileHash: input.file_hash,
      catatanMahasiswa: input.catatan_mahasiswa ?? null,
      submittedAt: new Date(),
      isLate: timing.isLate,
      lateMinutes: timing.lateMinutes,
      penaltyPercent: timing.penaltyPercent,
      status: 'submitted',
    },
    create: {
      tugasId: tugas.id,
      mahasiswaId: mhs.id,
      fileUrl: input.file_url,
      fileHash: input.file_hash,
      catatanMahasiswa: input.catatan_mahasiswa ?? null,
      isLate: timing.isLate,
      lateMinutes: timing.lateMinutes,
      penaltyPercent: timing.penaltyPercent,
      status: 'submitted',
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TUGAS_SUBMITTED',
    entityType: 'tugas_submissions',
    entityId: submission.id,
    metadata: { isLate: timing.isLate, penaltyPercent: timing.penaltyPercent },
    ipAddress: ip,
  });

  return submission;
}

export async function gradeTugasSubmission(
  submissionId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: GradeTugasInput,
  ip?: string
) {
  const existing = await prisma.tugasSubmission.findUnique({
    where: { id: submissionId },
    include: {
      tugas: {
        select: {
          kelas: { select: { dosen: { select: { userId: true } } } },
        },
      },
    },
  });

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Submission tugas tidak ditemukan');
  }

  if (actorRole === 'dosen' && existing.tugas.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  assertValidSubmissionTransition(existing.status as SubmissionStatus, input.status);

  const finalScore =
    input.status === 'graded' && input.nilai !== undefined
      ? Math.max(0, Number((input.nilai * (1 - existing.penaltyPercent / 100)).toFixed(2)))
      : null;

  const updated = await prisma.tugasSubmission.update({
    where: { id: submissionId },
    data: {
      status: input.status,
      nilai: finalScore,
      feedbackDosen: input.feedback_dosen ?? null,
      gradedById: actorUserId,
      gradedAt: new Date(),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TUGAS_GRADED',
    entityType: 'tugas_submissions',
    entityId: updated.id,
    metadata: { status: updated.status, rawNilai: input.nilai, finalScore },
    ipAddress: ip,
  });

  return updated;
}

export async function listTugasByKelas(kelasId: string) {
  return prisma.tugas.findMany({
    where: { kelasId },
    orderBy: { deadlineAt: 'asc' },
  });
}

export async function listSubmissionsByTugas(
  tugasId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const tugas = await prisma.tugas.findUnique({
    where: { id: tugasId },
    include: { kelas: { select: { dosen: { select: { userId: true } } } } },
  });
  if (!tugas) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tugas tidak ditemukan');
  }
  if (actorRole === 'dosen' && tugas.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  return prisma.tugasSubmission.findMany({
    where: { tugasId },
    include: {
      mahasiswa: {
        select: { id: true, nim: true, user: { select: { namaLengkap: true } } },
      },
    },
    orderBy: { submittedAt: 'desc' },
  });
}

export async function getMySubmissionForTugas(tugasId: string, actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const tugas = await prisma.tugas.findUnique({
    where: { id: tugasId },
    select: { id: true, kelasId: true },
  });
  if (!tugas) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tugas tidak ditemukan');
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId: tugas.kelasId },
    },
    select: { status: true },
  });
  if (!enrollment || enrollment.status !== 'approved') {
    throw new AppError(
      403,
      ERROR_CODES.ENROLLMENT_REQUIRED,
      'Anda tidak terdaftar aktif pada kelas tugas ini'
    );
  }

  return prisma.tugasSubmission.findUnique({
    where: { tugasId_mahasiswaId: { tugasId: tugas.id, mahasiswaId: mhs.id } },
  });
}

export async function autoMarkAlphaForExpiredSessions(kelasId?: string): Promise<number> {
  const now = new Date();
  const expiredSessions = await prisma.sesiKuliah.findMany({
    where: {
      lockAt: { lt: now },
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
          sumber: 'manual_dosen',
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

  const [totalSesi, records, policy] = await Promise.all([
    prisma.sesiKuliah.count({ where: { kelasId } }),
    prisma.presensi.findMany({
      where: { mahasiswaId: mhs.id, sesi: { kelasId } },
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
      },
    }),
  ]);

  const hadirCount = records.filter((r) => r.status === 'hadir').length;
  const terlambatCount = records.filter((r) => r.status === 'terlambat').length;
  const izinSakitCount = records.filter((r) => r.status === 'izin' || r.status === 'sakit').length;
  const attendancePercent =
    totalSesi > 0
      ? Number((((hadirCount + terlambatCount + izinSakitCount) / totalSesi) * 100).toFixed(2))
      : 0;

  return {
    kelas_id: kelasId,
    total_sesi: totalSesi,
    hadir_count: hadirCount,
    terlambat_count: terlambatCount,
    izin_sakit_count: izinSakitCount,
    attendance_percent: attendancePercent,
    policy: {
      min_attendance_percent: policy?.minAttendancePercent ?? 75,
      attendance_open_before_min: policy?.attendanceOpenBeforeMin ?? 15,
      attendance_tolerance_min: policy?.attendanceToleranceMin ?? 15,
    },
    records,
  };
}

async function assertSesiLecturerOwnership(
  sesiId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const sesi = await prisma.sesiKuliah.findUnique({
    where: { id: sesiId },
    include: {
      kelas: {
        select: {
          id: true,
          dosen: { select: { userId: true } },
        },
      },
    },
  });
  if (!sesi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tidak ditemukan');
  }
  if (actorRole === 'dosen' && sesi.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }
  return sesi;
}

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
        recordedAt: true,
      },
    }),
  ]);

  const presensiMap = new Map(presensis.map((p) => [p.mahasiswaId, p]));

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
    roster: enrollments.map((e) => {
      const p = presensiMap.get(e.mahasiswa.id) ?? null;
      return {
        mahasiswa_id: e.mahasiswa.id,
        nim: e.mahasiswa.nim,
        nama_lengkap: e.mahasiswa.user.namaLengkap,
        email: e.mahasiswa.user.email,
        presensi: p,
      };
    }),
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
      _count: { select: { enrollments: true } },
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
