import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type AttemptStatus,
  type CreateBankSoalInput,
  type CreateExamInput,
  type GradeAssessorAttemptInput,
  type SaveExamAnswerInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertSkemaAssessorAuthorized } from '../certification/certification.service.js';

export interface BankSoalLike {
  id: string;
  tipe: string;
  pertanyaan: string;
  opsiJson: unknown;
  kunciJawaban: string;
  bobotPoin: number;
}

export function computeAttemptExpiresAt(
  startedAt: Date,
  durasiMenit: number,
  windowEnd: Date
): Date {
  const durationEndMs = startedAt.getTime() + durasiMenit * 60 * 1000;
  return new Date(Math.min(durationEndMs, windowEnd.getTime()));
}

export function sanitizeQuestionsForClient(soals: BankSoalLike[]) {
  return soals.map((s) => ({
    id: s.id,
    tipe: s.tipe,
    pertanyaan: s.pertanyaan,
    opsi_json: s.opsiJson,
    bobot_poin: s.bobotPoin,
  }));
}

export function gradePgAnswers(
  soals: BankSoalLike[],
  jawabanMap: Record<string, string>
): {
  pgScorePercent: number;
  earnedPgPoints: number;
  totalPoints: number;
  hasManualQuestions: boolean;
} {
  let totalPoints = 0;
  let earnedPgPoints = 0;
  let hasManualQuestions = false;

  for (const soal of soals) {
    totalPoints += soal.bobotPoin;
    if (soal.tipe === 'pg') {
      const userAnswer = (jawabanMap[soal.id] ?? '').trim().toUpperCase();
      const key = soal.kunciJawaban.trim().toUpperCase();
      if (userAnswer && userAnswer === key) {
        earnedPgPoints += soal.bobotPoin;
      }
    } else {
      hasManualQuestions = true;
    }
  }

  const pgScorePercent =
    totalPoints > 0 ? Number(((earnedPgPoints / totalPoints) * 100).toFixed(2)) : 0;

  return { pgScorePercent, earnedPgPoints, totalPoints, hasManualQuestions };
}

export function assertAttemptMutable(
  status: AttemptStatus,
  expiresAt: Date,
  gracePeriodSec: number,
  now = new Date()
): void {
  if (status !== 'in_progress') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Attempt ujian berstatus '${status}' dan tidak dapat diubah lagi`
    );
  }
  const hardLimitMs = expiresAt.getTime() + gracePeriodSec * 1000;
  if (now.getTime() > hardLimitMs) {
    throw new AppError(409, ERROR_CODES.EXAM_EXPIRED, 'Waktu pengerjaan ujian telah habis');
  }
}

export async function createBankSoal(
  input: CreateBankSoalInput,
  actorUserId: string,
  ip?: string
) {
  if (!input.skema_id && !input.mata_kuliah_id && !input.pmb_period_id) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Bank soal harus terhubung ke skema_id, mata_kuliah_id, atau pmb_period_id'
    );
  }

  const soal = await prisma.bankSoal.create({
    data: {
      skemaId: input.skema_id ?? null,
      mataKuliahId: input.mata_kuliah_id ?? null,
      pmbPeriodId: input.pmb_period_id ?? null,
      tipe: input.tipe,
      pertanyaan: input.pertanyaan,
      opsiJson: (input.opsi_json ?? undefined) as Prisma.InputJsonValue | undefined,
      kunciJawaban: input.kunci_jawaban,
      bobotPoin: input.bobot_poin,
      createdById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'BANK_SOAL_CREATED',
    entityType: 'bank_soals',
    entityId: soal.id,
    ipAddress: ip,
  });

  return soal;
}

export async function createExam(
  input: CreateExamInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  if (actorRole === 'dosen') {
    if (!input.kelas_id) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Dosen hanya dapat membuat ujian untuk kelas kuliah');
    }
    const kelas = await prisma.kelasKuliah.findUnique({
      where: { id: input.kelas_id },
      select: { dosen: { select: { userId: true } } },
    });
    if (!kelas || kelas.dosen.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
    }
  }

  const exam = await prisma.exam.create({
    data: {
      kelasId: input.kelas_id ?? null,
      skemaId: input.skema_id ?? null,
      pmbPeriodId: input.pmb_period_id ?? null,
      jenis: input.jenis,
      judul: input.judul,
      windowStart: input.window_start,
      windowEnd: input.window_end,
      durasiMenit: input.durasi_menit,
      jumlahSoal: input.jumlah_soal,
      isRandomized: input.is_randomized,
      passingGrade: input.passing_grade,
      maxAttempts: input.max_attempts,
      createdById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'EXAM_CREATED',
    entityType: 'exams',
    entityId: exam.id,
    ipAddress: ip,
  });

  return exam;
}

export async function startExamAttempt(
  examId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      kelas: { select: { id: true, mataKuliahId: true } },
      skema: { select: { id: true, certificateType: true } },
      pmbPeriod: { select: { id: true } },
    },
  });

  if (!exam) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Ujian tidak ditemukan');
  }

  const now = new Date();
  if (now < exam.windowStart || now > exam.windowEnd) {
    throw new AppError(409, ERROR_CODES.EXAM_EXPIRED, 'Ujian di luar jadwal yang ditentukan');
  }

  // Resume existing in_progress attempt if still valid
  const activeAttempt = await prisma.examAttempt.findFirst({
    where: { examId: exam.id, userId: actorUserId, status: 'in_progress' },
  });
  if (activeAttempt && activeAttempt.expiresAt > now) {
    const soalIds = activeAttempt.soalOrderJson as string[];
    const soals = await prisma.bankSoal.findMany({ where: { id: { in: soalIds } } });
    const ordered = soalIds
      .map((id) => soals.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));

    return {
      attempt: activeAttempt,
      questions: sanitizeQuestionsForClient(ordered),
    };
  }

  let bonusAttempts = 0;

  // Authorization & policy checks
  if (exam.kelas) {
    if (actorRole !== 'mahasiswa') {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Ujian mata kuliah hanya untuk mahasiswa');
    }
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true },
    });
    if (!mhs) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');

    const enrolled = await prisma.enrollment.findUnique({
      where: { mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId: exam.kelas.id } },
      select: { status: true },
    });
    if (!enrolled || enrolled.status !== 'approved') {
      throw new AppError(
        403,
        ERROR_CODES.ENROLLMENT_REQUIRED,
        'Anda tidak terdaftar aktif pada kelas ujian ini'
      );
    }

    if (exam.jenis === 'uas') {
      const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
      if (policy && policy.attendanceEnforcement === 'block_uas') {
        const totalSesi = await prisma.sesiKuliah.count({ where: { kelasId: exam.kelas.id } });
        if (totalSesi > 0) {
          const attended = await prisma.presensi.count({
            where: {
              mahasiswaId: mhs.id,
              sesi: { kelasId: exam.kelas.id },
              status: { in: ['hadir', 'izin', 'sakit'] },
            },
          });
          const percent = (attended / totalSesi) * 100;
          if (percent < policy.minAttendancePercent) {
            throw new AppError(
              403,
              ERROR_CODES.ATTENDANCE_INSUFFICIENT,
              `Kehadiran (${percent.toFixed(0)}%) di bawah batas minimal UAS (${policy.minAttendancePercent}%)`
            );
          }
        }
      }
    }

    bonusAttempts = await prisma.izinDispensasi.count({
      where: {
        mahasiswaId: mhs.id,
        kelasId: exam.kelas.id,
        targetType: 'exam',
        targetId: exam.id,
        status: 'approved',
      },
    });
  } else if (exam.skema) {
    const certEnrolled = await prisma.sertifikasiEnrollment.findUnique({
      where: { userId_skemaId: { userId: actorUserId, skemaId: exam.skema.id } },
      select: { status: true },
    });
    if (!certEnrolled || certEnrolled.status !== 'active') {
      throw new AppError(
        403,
        ERROR_CODES.ENROLLMENT_REQUIRED,
        'Anda belum terdaftar aktif pada skema sertifikasi ini'
      );
    }
  } else if (exam.pmbPeriod) {
    const user = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { email: true },
    });
    const applicant = await prisma.pmbApplicant.findFirst({
      where: {
        periodId: exam.pmbPeriod.id,
        OR: [
          { userId: actorUserId },
          ...(user ? [{ email: user.email.toLowerCase() }] : []),
        ],
      },
      select: { status: true },
    });
    if (!applicant || !['selection_test', 'verified'].includes(applicant.status)) {
      throw new AppError(
        403,
        ERROR_CODES.ENROLLMENT_REQUIRED,
        'Anda belum terjadwal untuk mengikuti tes seleksi CBT gelombang PMB ini'
      );
    }
  }

  const prevCount = await prisma.examAttempt.count({
    where: { examId: exam.id, userId: actorUserId },
  });
  if (prevCount >= exam.maxAttempts + bonusAttempts) {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'Kuota percobaan ujian telah habis');
  }

  // Pull questions
  const pool = await prisma.bankSoal.findMany({
    where: exam.skema
      ? { skemaId: exam.skema.id }
      : exam.pmbPeriod
        ? { pmbPeriodId: exam.pmbPeriod.id }
        : { mataKuliahId: exam.kelas!.mataKuliahId },
  });

  if (pool.length === 0) {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'Bank soal untuk ujian ini masih kosong');
  }

  const shuffled = exam.isRandomized ? [...pool].sort(() => Math.random() - 0.5) : pool;
  const selected = shuffled.slice(0, Math.min(exam.jumlahSoal, shuffled.length));
  const soalOrder = selected.map((s) => s.id);
  const expiresAt = computeAttemptExpiresAt(now, exam.durasiMenit, exam.windowEnd);

  const attempt = await prisma.examAttempt.create({
    data: {
      examId: exam.id,
      userId: actorUserId,
      attemptNo: prevCount + 1,
      startedAt: now,
      expiresAt,
      status: 'in_progress',
      soalOrderJson: soalOrder,
      jawabanJson: {},
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'EXAM_ATTEMPT_STARTED',
    entityType: 'exam_attempts',
    entityId: attempt.id,
    ipAddress: ip,
  });

  return {
    attempt,
    questions: sanitizeQuestionsForClient(selected),
  };
}

export async function saveExamAnswer(
  attemptId: string,
  actorUserId: string,
  input: SaveExamAnswerInput
) {
  const attempt = await prisma.examAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.userId !== actorUserId) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
  }

  const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
  assertAttemptMutable(
    attempt.status as AttemptStatus,
    attempt.expiresAt,
    policy?.examGracePeriodSec ?? 60
  );

  const soalOrder = attempt.soalOrderJson as string[];
  if (!soalOrder.includes(input.soal_id)) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Soal bukan bagian dari paket ujian ini');
  }

  const currentJawaban = (attempt.jawabanJson as Record<string, string>) ?? {};
  const nextJawaban = { ...currentJawaban, [input.soal_id]: input.jawaban };

  return prisma.examAttempt.update({
    where: { id: attempt.id },
    data: {
      jawabanJson: nextJawaban,
      tabSwitchCount: { increment: input.tab_switch_increment },
    },
    select: {
      id: true,
      status: true,
      expiresAt: true,
      tabSwitchCount: true,
    },
  });
}

async function finalizeAttemptScoring(attemptId: string, targetStatus: 'submitted' | 'auto_submitted') {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: { skema: { select: { certificateType: true } } },
      },
    },
  });
  if (!attempt) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
  }

  const soalIds = attempt.soalOrderJson as string[];
  const soals = await prisma.bankSoal.findMany({ where: { id: { in: soalIds } } });
  const jawabanMap = (attempt.jawabanJson as Record<string, string>) ?? {};

  const { pgScorePercent, hasManualQuestions } = gradePgAnswers(soals, jawabanMap);
  const needsAssessor =
    hasManualQuestions || attempt.exam.skema?.certificateType === 'BNSP_COMPETENCY';

  const finalStatus: AttemptStatus = needsAssessor ? 'pending_assessor_review' : targetStatus;
  const passingGrade = Number(attempt.exam.passingGrade);
  const isPassed = needsAssessor ? null : pgScorePercent >= passingGrade;

  const updated = await prisma.examAttempt.update({
    where: { id: attempt.id },
    data: {
      status: finalStatus,
      submittedAt: new Date(),
      skorAkhir: pgScorePercent,
      isPassed,
    },
  });

  if (attempt.exam.pmbPeriodId && attempt.exam.jenis === 'pmb_seleksi' && !needsAssessor) {
    const user = await prisma.user.findUnique({
      where: { id: attempt.userId },
      select: { email: true },
    });
    await prisma.pmbApplicant.updateMany({
      where: {
        periodId: attempt.exam.pmbPeriodId,
        OR: [
          { userId: attempt.userId },
          ...(user ? [{ email: user.email.toLowerCase() }] : []),
        ],
      },
      data: { cbtScore: pgScorePercent },
    });
  }

  return updated;
}

export async function submitExamAttempt(
  attemptId: string,
  actorUserId: string,
  ip?: string
) {
  const attempt = await prisma.examAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.userId !== actorUserId) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
  }

  const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
  assertAttemptMutable(
    attempt.status as AttemptStatus,
    attempt.expiresAt,
    policy?.examGracePeriodSec ?? 60
  );

  const updated = await finalizeAttemptScoring(attempt.id, 'submitted');

  await recordActivityLog({
    userId: actorUserId,
    action: 'EXAM_ATTEMPT_SUBMITTED',
    entityType: 'exam_attempts',
    entityId: updated.id,
    metadata: { status: updated.status, skorAkhir: updated.skorAkhir },
    ipAddress: ip,
  });

  return updated;
}

export async function reviewAssessorAttempt(
  attemptId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: GradeAssessorAttemptInput,
  ip?: string
) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        select: {
          passingGrade: true,
          kelasId: true,
          skemaId: true,
          kelas: { select: { dosen: { select: { userId: true } } } },
        },
      },
    },
  });
  if (!attempt) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
  }
  if (actorRole === 'dosen') {
    if (!attempt.exam.kelas || attempt.exam.kelas.dosen.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ujian ini');
    }
  } else if (actorRole === 'instruktur_asesor' && attempt.exam.skemaId) {
    await assertSkemaAssessorAuthorized(attempt.exam.skemaId, actorUserId, actorRole);
  }
  if (attempt.status !== 'pending_assessor_review' && attempt.status !== 'submitted') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Attempt tidak berada pada antrean penilaian asesor/dosen'
    );
  }

  const soalIds = attempt.soalOrderJson as string[];
  const soals = await prisma.bankSoal.findMany({ where: { id: { in: soalIds } } });
  const jawabanMap = (attempt.jawabanJson as Record<string, string>) ?? {};
  const { earnedPgPoints, totalPoints } = gradePgAnswers(soals, jawabanMap);

  const combinedPoints = Math.min(totalPoints, earnedPgPoints + input.manual_score_points);
  const skorAkhir =
    totalPoints > 0 ? Number(((combinedPoints / totalPoints) * 100).toFixed(2)) : 0;
  const isPassed =
    input.is_competent !== undefined
      ? input.is_competent
      : skorAkhir >= Number(attempt.exam.passingGrade);

  const updated = await prisma.examAttempt.update({
    where: { id: attemptId },
    data: {
      status: 'graded',
      skorAkhir,
      isPassed,
      catatanAsesor: input.catatan_asesor ?? null,
      reviewedById: actorUserId,
      reviewedAt: new Date(),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'EXAM_ATTEMPT_REVIEWED',
    entityType: 'exam_attempts',
    entityId: updated.id,
    metadata: { skorAkhir, isPassed },
    ipAddress: ip,
  });

  return updated;
}

export async function autoSubmitExpiredAttempts(): Promise<number> {
  const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
  const graceSec = policy?.examGracePeriodSec ?? 60;
  const cutoff = new Date(Date.now() - graceSec * 1000);

  const expired = await prisma.examAttempt.findMany({
    where: { status: 'in_progress', expiresAt: { lt: cutoff } },
    select: { id: true },
  });

  for (const item of expired) {
    await finalizeAttemptScoring(item.id, 'auto_submitted');
  }
  return expired.length;
}

export async function listExamsByKelas(kelasId: string) {
  return prisma.exam.findMany({
    where: { kelasId },
    orderBy: { windowStart: 'asc' },
  });
}

export async function listExamsBySkema(skemaId: string) {
  return prisma.exam.findMany({
    where: { skemaId },
    orderBy: { windowStart: 'asc' },
  });
}

export async function listExamsByPmbPeriod(pmbPeriodId: string) {
  return prisma.exam.findMany({
    where: { pmbPeriodId },
    orderBy: { windowStart: 'asc' },
  });
}

export async function listExamAttempts(
  examId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { kelas: { select: { dosen: { select: { userId: true } } } } },
  });
  if (!exam) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Ujian tidak ditemukan');
  }
  if (actorRole === 'dosen' && (!exam.kelas || exam.kelas.dosen.userId !== actorUserId)) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu ujian ini');
  }
  if (actorRole === 'instruktur_asesor' && exam.skemaId) {
    await assertSkemaAssessorAuthorized(exam.skemaId, actorUserId, actorRole);
  }

  return prisma.examAttempt.findMany({
    where: { examId },
    include: {
      user: {
        select: {
          id: true,
          namaLengkap: true,
          email: true,
          mahasiswaProfile: { select: { nim: true } },
        },
      },
      certificate: {
        select: { id: true, nomorSertifikat: true, status: true },
      },
    },
    orderBy: { startedAt: 'desc' },
  });
}

export async function getExamAttemptReviewDetail(
  attemptId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      user: {
        select: {
          id: true,
          namaLengkap: true,
          email: true,
          mahasiswaProfile: { select: { nim: true } },
        },
      },
      exam: {
        select: {
          id: true,
          judul: true,
          jenis: true,
          passingGrade: true,
          skemaId: true,
          kelasId: true,
          kelas: { select: { dosen: { select: { userId: true } } } },
        },
      },
      certificate: {
        select: { id: true, nomorSertifikat: true, status: true },
      },
    },
  });
  if (!attempt) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
  }
  if (actorRole === 'dosen') {
    if (!attempt.exam.kelas || attempt.exam.kelas.dosen.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ujian ini');
    }
  } else if (actorRole === 'instruktur_asesor' && attempt.exam.skemaId) {
    await assertSkemaAssessorAuthorized(attempt.exam.skemaId, actorUserId, actorRole);
  }

  const soalIds = (attempt.soalOrderJson as string[]) ?? [];
  const soals = await prisma.bankSoal.findMany({ where: { id: { in: soalIds } } });
  const ordered = soalIds
    .map((id) => soals.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const jawabanMap = (attempt.jawabanJson as Record<string, string>) ?? {};
  const { earnedPgPoints, totalPoints, hasManualQuestions } = gradePgAnswers(ordered, jawabanMap);
  const manualPointsPool = ordered
    .filter((s) => s.tipe !== 'pg')
    .reduce((sum, s) => sum + s.bobotPoin, 0);

  return {
    attempt: {
      id: attempt.id,
      attemptNo: attempt.attemptNo,
      status: attempt.status,
      skorAkhir: attempt.skorAkhir,
      isPassed: attempt.isPassed,
      catatanAsesor: attempt.catatanAsesor,
      tabSwitchCount: attempt.tabSwitchCount,
      submittedAt: attempt.submittedAt,
      user: attempt.user,
      certificate: attempt.certificate,
    },
    exam: {
      id: attempt.exam.id,
      judul: attempt.exam.judul,
      jenis: attempt.exam.jenis,
      passingGrade: attempt.exam.passingGrade,
    },
    scoring_summary: {
      earned_pg_points: earnedPgPoints,
      total_points: totalPoints,
      manual_points_pool: manualPointsPool,
      has_manual_questions: hasManualQuestions,
    },
    items: ordered.map((s) => ({
      soal_id: s.id,
      tipe: s.tipe,
      pertanyaan: s.pertanyaan,
      opsi_json: s.opsiJson,
      kunci_jawaban: s.kunciJawaban,
      bobot_poin: s.bobotPoin,
      jawaban_peserta: jawabanMap[s.id] ?? '',
    })),
  };
}

export async function listBankSoals(filters: {
  skemaId?: string;
  mataKuliahId?: string;
  pmbPeriodId?: string;
}) {
  if (!filters.skemaId && !filters.mataKuliahId && !filters.pmbPeriodId) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Query skema_id, mata_kuliah_id, atau pmb_period_id wajib disertakan'
    );
  }
  return prisma.bankSoal.findMany({
    where: {
      ...(filters.skemaId ? { skemaId: filters.skemaId } : {}),
      ...(filters.mataKuliahId ? { mataKuliahId: filters.mataKuliahId } : {}),
      ...(filters.pmbPeriodId ? { pmbPeriodId: filters.pmbPeriodId } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function deleteBankSoal(
  soalId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const soal = await prisma.bankSoal.findUnique({ where: { id: soalId } });
  if (!soal) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Soal tidak ditemukan');
  }
  if (
    !['admin_academy', 'admin_akademik'].includes(actorRole) &&
    soal.createdById !== actorUserId
  ) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak menghapus soal ini');
  }

  await prisma.bankSoal.delete({ where: { id: soalId } });

  await recordActivityLog({
    userId: actorUserId,
    action: 'BANK_SOAL_DELETED',
    entityType: 'bank_soals',
    entityId: soalId,
    ipAddress: ip,
  });

  return { deleted: true };
}
