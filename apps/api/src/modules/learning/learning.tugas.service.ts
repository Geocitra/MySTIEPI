import {
  ERROR_CODES,
  type CreateTugasInput,
  type GradeTugasInput,
  type SubmissionStatus,
  type SubmitTugasInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertValidSubmissionTransition, evaluateSubmissionTiming } from './learning.shared.js';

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
          kelasId: true,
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

  const finalizedNilai = await prisma.nilaiAkhir.findFirst({
    where: {
      isFinalized: true,
      enrollment: {
        mahasiswaId: existing.mahasiswaId,
        kelasId: existing.tugas.kelasId,
      },
    },
    select: { id: true },
  });
  if (finalizedNilai) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Nilai akhir mahasiswa untuk kelas ini sudah difinalisasi. Ajukan reopen nilai ke Admin Akademik.'
    );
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

