import type { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  ERROR_CODES,
  type ConvertPmbToMahasiswaInput,
  type PmbStatus,
  type ReviewPmbApplicantInput,
  type UpdatePmbDocumentsInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { generateNextNim } from '../academic/academic.codegen.service.js';
import { assertValidPmbTransition } from './pmb.period.service.js';

export async function reviewPmbApplicant(
  applicantId: string,
  input: ReviewPmbApplicantInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.pmbApplicant.findUnique({ where: { id: applicantId } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data pendaftar PMB tidak ditemukan');
  }

  assertValidPmbTransition(existing.status as PmbStatus, input.status);

  const updated = await prisma.pmbApplicant.update({
    where: { id: applicantId },
    data: {
      status: input.status,
      catatanSeleksi: input.catatan_seleksi ?? existing.catatanSeleksi,
      ...(input.interview_score !== undefined ? { interviewScore: input.interview_score } : {}),
      ...(input.cbt_score !== undefined ? { cbtScore: input.cbt_score } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: `PMB_APPLICANT_${input.status.toUpperCase()}`,
    entityType: 'pmb_applicants',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}

export async function convertPmbToMahasiswa(
  applicantId: string,
  input: ConvertPmbToMahasiswaInput,
  actorUserId: string,
  ip?: string
) {
  const applicant = await prisma.pmbApplicant.findUnique({
    where: { id: applicantId },
    include: {
      period: {
        select: {
          biayaDaftarUlang: true,
          tahunAkademik: { select: { nama: true } },
        },
      },
    },
  });
  if (!applicant) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data pendaftar PMB tidak ditemukan');
  }
  if (
    Number(applicant.period.biayaDaftarUlang) > 0 &&
    applicant.status !== 're_registered'
  ) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Pendaftar wajib melunasi biaya daftar ulang terlebih dahulu sebelum diterbitkan NIM'
    );
  }

  assertValidPmbTransition(applicant.status as PmbStatus, 'converted');

  const passwordHash = await bcrypt.hash(input.password, 12);
  const prodiId = input.prodi_diterima_id ?? applicant.prodiPilihan1Id;

  const isAutoNim = input.nim.trim().toUpperCase() === 'AUTO';
  const [prodiTarget, existingNim] = await Promise.all([
    prisma.programStudi.findUnique({
      where: { id: prodiId },
      select: { id: true, isActive: true },
    }),
    isAutoNim
      ? Promise.resolve(null)
      : prisma.mahasiswaProfile.findUnique({
          where: { nim: input.nim },
          select: { id: true },
        }),
  ]);
  if (!prodiTarget || !prodiTarget.isActive) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi diterima tidak ditemukan atau non-aktif');
  }
  if (existingNim) {
    throw new AppError(409, ERROR_CODES.CONFLICT, `NIM ${input.nim} sudah terdaftar pada sistem`);
  }
  const masaRegistrasiAwal = applicant.period.tahunAkademik?.nama ?? `${input.angkatan} Ganjil`;

  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existingUser = await tx.user.findUnique({
      where: { email: applicant.email },
      select: { id: true, primaryRole: true },
    });

    let user: {
      id: string;
      email: string;
      namaLengkap: string;
      primaryRole: string;
    };

    if (existingUser) {
      if (existingUser.primaryRole !== 'peserta_umum') {
        throw new AppError(
          409,
          ERROR_CODES.CONFLICT,
          `Email ${applicant.email} sudah terdaftar dengan role '${existingUser.primaryRole}'`
        );
      }
      user = await tx.user.update({
        where: { id: existingUser.id },
        data: {
          passwordHash,
          namaLengkap: applicant.namaLengkap,
          noHp: applicant.noHp,
          primaryRole: 'mahasiswa',
          isActive: true,
        },
        select: { id: true, email: true, namaLengkap: true, primaryRole: true },
      });
    } else {
      user = await tx.user.create({
        data: {
          email: applicant.email,
          passwordHash,
          namaLengkap: applicant.namaLengkap,
          noHp: applicant.noHp,
          primaryRole: 'mahasiswa',
          isActive: true,
        },
        select: { id: true, email: true, namaLengkap: true, primaryRole: true },
      });
    }

    const resolvedNim = isAutoNim
      ? (await generateNextNim(tx, prodiId, input.angkatan)).nim
      : input.nim;

    const profile = await tx.mahasiswaProfile.create({
      data: {
        userId: user.id,
        nim: resolvedNim,
        prodiId,
        angkatan: input.angkatan,
        statusAkademik: 'aktif',
        masaRegistrasiAwal,
      },
    });

    await tx.mahasiswaBiodata.create({
      data: {
        mahasiswaId: profile.id,
        nik: applicant.nik,
        ajukanAlihKredit: applicant.isRpl,
        namaPtAsal: applicant.asalPerguruanTinggi,
      },
    });

    const docsToSync: Array<{
      mahasiswaId: string;
      jenisDokumen: 'PAS_FOTO' | 'KTP' | 'IJAZAH' | 'TRANSKRIP_RPL';
      fileUrl: string;
      status: 'verified';
    }> = [];
    if (applicant.pasFotoUrl) {
      docsToSync.push({
        mahasiswaId: profile.id,
        jenisDokumen: 'PAS_FOTO',
        fileUrl: applicant.pasFotoUrl,
        status: 'verified',
      });
    }
    if (applicant.ktpUrl) {
      docsToSync.push({
        mahasiswaId: profile.id,
        jenisDokumen: 'KTP',
        fileUrl: applicant.ktpUrl,
        status: 'verified',
      });
    }
    if (applicant.ijazahUrl) {
      docsToSync.push({
        mahasiswaId: profile.id,
        jenisDokumen: 'IJAZAH',
        fileUrl: applicant.ijazahUrl,
        status: 'verified',
      });
    }
    if (applicant.transkripRplUrl) {
      docsToSync.push({
        mahasiswaId: profile.id,
        jenisDokumen: 'TRANSKRIP_RPL',
        fileUrl: applicant.transkripRplUrl,
        status: 'verified',
      });
    }
    if (docsToSync.length > 0) {
      await tx.mahasiswaDocument.createMany({ data: docsToSync });
    }

    const updatedApplicant = await tx.pmbApplicant.update({
      where: { id: applicant.id },
      data: {
        status: 'converted',
        convertedUserId: user.id,
      },
    });

    return { user, profile, applicant: updatedApplicant };
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PMB_CONVERTED_TO_MAHASISWA',
    entityType: 'pmb_applicants',
    entityId: applicant.id,
    metadata: { nim: input.nim, userId: result.user.id },
    ipAddress: ip,
  });

  return result;
}

export async function listPmbApplicants(filters: { periodId?: string; status?: PmbStatus }) {
  return prisma.pmbApplicant.findMany({
    where: {
      ...(filters.periodId ? { periodId: filters.periodId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    },
    include: {
      period: {
        select: {
          id: true,
          namaGelombang: true,
          jalur: true,
          requiresCbt: true,
          biayaDaftarUlang: true,
        },
      },
      prodiPilihan1: { select: { id: true, kodeProdi: true, namaProdi: true } },
      prodiPilihan2: { select: { id: true, kodeProdi: true, namaProdi: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

export async function listMyPmbApplications(actorUserId: string) {
  return prisma.pmbApplicant.findMany({
    where: {
      OR: [{ userId: actorUserId }, { convertedUserId: actorUserId }],
    },
    include: {
      period: {
        select: {
          id: true,
          namaGelombang: true,
          jalur: true,
          requiresCbt: true,
          biayaDaftarUlang: true,
          exams: {
            select: {
              id: true,
              judul: true,
              jenis: true,
              windowStart: true,
              windowEnd: true,
              durasiMenit: true,
            },
          },
        },
      },
      prodiPilihan1: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
      prodiPilihan2: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updatePmbDocuments(
  applicantId: string,
  actorUserId: string,
  input: UpdatePmbDocumentsInput,
  ip?: string
) {
  const applicant = await prisma.pmbApplicant.findUnique({ where: { id: applicantId } });
  if (!applicant) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data pendaftar PMB tidak ditemukan');
  }
  const isOwner = applicant.userId === actorUserId || applicant.convertedUserId === actorUserId;
  if (!isOwner) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak mengubah berkas pendaftar ini');
  }
  if (!['verified', 'revision_needed'].includes(applicant.status)) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Berkas hanya dapat diperbarui setelah pembayaran admisi lunas atau saat diminta revisi'
    );
  }

  const updated = await prisma.pmbApplicant.update({
    where: { id: applicantId },
    data: {
      ...(input.ktp_url !== undefined ? { ktpUrl: input.ktp_url } : {}),
      ...(input.ijazah_url !== undefined ? { ijazahUrl: input.ijazah_url } : {}),
      ...(input.pas_foto_url !== undefined ? { pasFotoUrl: input.pas_foto_url } : {}),
      ...(input.transkrip_rpl_url !== undefined
        ? { transkripRplUrl: input.transkrip_rpl_url }
        : {}),
      ...(applicant.status === 'revision_needed' ? { status: 'verified' } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PMB_DOCUMENTS_UPDATED',
    entityType: 'pmb_applicants',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}

export { checkoutReRegistration, claimPmbApplicant } from './pmb.conversion.service.js';
