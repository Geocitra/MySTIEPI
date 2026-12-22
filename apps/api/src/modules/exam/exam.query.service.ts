import { ERROR_CODES, hasAnyRole, ROLE_GROUPS, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertSkemaAssessorAuthorized } from '../certification/certification.service.js';
import { gradePgAnswers } from './exam.shared.js';

export async function listExamsByKelas(kelasId: string) {
  return prisma.exam.findMany({
    where: { kelasId },
    orderBy: { windowStart: 'asc' },
  });
}

export async function listExamsBySkema(
  skemaId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  if (actorRole === 'instruktur_asesor') {
    await assertSkemaAssessorAuthorized(skemaId, actorUserId, actorRole);
  } else if (actorRole === 'mahasiswa' || actorRole === 'peserta_umum') {
    const enrolled = await prisma.sertifikasiEnrollment.findUnique({
      where: { userId_skemaId: { userId: actorUserId, skemaId } },
      select: { status: true },
    });
    if (!enrolled || enrolled.status !== 'active') {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Anda harus terdaftar aktif pada skema ini untuk melihat jadwal ujian'
      );
    }
  } else if (!hasAnyRole(actorRole, ROLE_GROUPS.LSP_ADMIN)) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses daftar ujian skema ditolak');
  }

  return prisma.exam.findMany({
    where: { skemaId },
    orderBy: { windowStart: 'asc' },
  });
}

export async function listExamsByPmbPeriod(
  pmbPeriodId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  if (actorRole === 'peserta_umum' || actorRole === 'mahasiswa') {
    const applicant = await prisma.pmbApplicant.findFirst({
      where: {
        periodId: pmbPeriodId,
        OR: [{ userId: actorUserId }, { convertedUserId: actorUserId }],
        status: {
          in: [
            'verified',
            'selection_test',
            'passed',
            're_registration_pending',
            're_registered',
            'converted',
          ],
        },
      },
      select: { id: true },
    });
    if (!applicant) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Anda tidak terdaftar sebagai peserta aktif pada gelombang PMB ini'
      );
    }
  } else if (!hasAnyRole(actorRole, ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN)) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses daftar ujian PMB ditolak');
  }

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
  if (actorRole === 'instruktur_asesor') {
    if (!exam.skemaId) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Instruktur/Asesor tidak berwenang mengakses ujian akademik atau PMB'
      );
    }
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
  } else if (actorRole === 'instruktur_asesor') {
    if (!attempt.exam.skemaId) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Instruktur/Asesor tidak berwenang mengakses detail ujian akademik atau PMB'
      );
    }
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

export async function listBankSoals(
  filters: {
    skemaId?: string;
    mataKuliahId?: string;
    pmbPeriodId?: string;
  },
  actorUserId: string,
  actorRole: UserRole
) {
  if (!filters.skemaId && !filters.mataKuliahId && !filters.pmbPeriodId) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Query skema_id, mata_kuliah_id, atau pmb_period_id wajib disertakan'
    );
  }

  if (actorRole === 'dosen') {
    if (!filters.mataKuliahId || filters.skemaId || filters.pmbPeriodId) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Dosen hanya dapat mengakses bank soal mata kuliah yang diampu'
      );
    }
    const teaches = await prisma.kelasKuliah.findFirst({
      where: { mataKuliahId: filters.mataKuliahId, dosen: { userId: actorUserId } },
      select: { id: true },
    });
    if (!teaches) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Anda tidak mengampu kelas pada mata kuliah ini'
      );
    }
  } else if (actorRole === 'instruktur_asesor') {
    if (!filters.skemaId || filters.mataKuliahId || filters.pmbPeriodId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Asesor hanya dapat mengakses soal skema LSP');
    }
    await assertSkemaAssessorAuthorized(filters.skemaId, actorUserId, actorRole);
  } else if (actorRole === 'admin_academy' && (filters.pmbPeriodId || filters.mataKuliahId)) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Admin Academy hanya dapat mengakses bank soal skema LSP'
    );
  }
  return prisma.bankSoal.findMany({
    where: {
      isArchived: false,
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
  const canDelete =
    soal.createdById === actorUserId ||
    (soal.skemaId
      ? hasAnyRole(actorRole, ROLE_GROUPS.LSP_ADMIN)
      : soal.pmbPeriodId
        ? hasAnyRole(actorRole, [...ROLE_GROUPS.ACADEMIC_ADMIN, ...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN])
        : hasAnyRole(actorRole, ROLE_GROUPS.ACADEMIC_ADMIN));
  if (!canDelete) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak menghapus soal ini');
  }

  const usedAttempts = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM exam_attempts
    WHERE soal_order_json::jsonb @> ${JSON.stringify([soalId])}::jsonb
    LIMIT 1
  `;

  if (usedAttempts.length > 0) {
    await prisma.bankSoal.update({
      where: { id: soalId },
      data: { isArchived: true },
    });

    await recordActivityLog({
      userId: actorUserId,
      action: 'BANK_SOAL_ARCHIVED',
      entityType: 'bank_soals',
      entityId: soalId,
      ipAddress: ip,
    });

    return { deleted: false, archived: true };
  }

  await prisma.bankSoal.delete({ where: { id: soalId } });

  await recordActivityLog({
    userId: actorUserId,
    action: 'BANK_SOAL_DELETED',
    entityType: 'bank_soals',
    entityId: soalId,
    ipAddress: ip,
  });

  return { deleted: true, archived: false };
}
