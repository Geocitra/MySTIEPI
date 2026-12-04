import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  ERROR_CODES,
  type ConvertPmbToMahasiswaInput,
  type CreatePmbPeriodInput,
  type PmbStatus,
  type RegisterPmbApplicantInput,
  type ReviewPmbApplicantInput,
  type UpdatePmbDocumentsInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { calculateGrowthPartnerCommission } from '../billing/billing.service.js';

const VALID_PMB_TRANSITIONS: Record<PmbStatus, readonly PmbStatus[]> = {
  draft: ['pending_payment', 'verified', 'rejected'],
  pending_payment: ['verified', 'rejected'],
  verified: ['revision_needed', 'selection_test', 'passed', 'rejected'],
  revision_needed: ['verified', 'rejected'],
  selection_test: ['passed', 'rejected'],
  passed: ['re_registration_pending', 're_registered', 'converted', 'rejected'],
  re_registration_pending: ['re_registered', 'rejected'],
  re_registered: ['converted'],
  rejected: [],
  converted: [],
};

export function assertValidPmbTransition(from: PmbStatus, to: PmbStatus): void {
  if (!VALID_PMB_TRANSITIONS[from].includes(to)) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Transisi status PMB dari '${from}' ke '${to}' tidak diizinkan`
    );
  }
}

export async function listActivePmbPeriods() {
  return prisma.pmbPeriod.findMany({
    where: { isActive: true },
    include: { tahunAkademik: { select: { kode: true, nama: true } } },
    orderBy: { openAt: 'desc' },
  });
}

export async function createPmbPeriod(
  input: CreatePmbPeriodInput,
  actorUserId: string,
  ip?: string
) {
  const ta = await prisma.tahunAkademik.findUnique({
    where: { id: input.tahun_akademik_id },
    select: { id: true },
  });
  if (!ta) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tahun akademik tidak ditemukan');
  }

  const period = await prisma.pmbPeriod.create({
    data: {
      tahunAkademikId: input.tahun_akademik_id,
      namaGelombang: input.nama_gelombang,
      jalur: input.jalur,
      biayaPendaftaran: input.biaya_pendaftaran,
      biayaDaftarUlang: input.biaya_daftar_ulang,
      requiresCbt: input.requires_cbt,
      openAt: input.open_at,
      closeAt: input.close_at,
      isActive: input.is_active,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PMB_PERIOD_CREATED',
    entityType: 'pmb_periods',
    entityId: period.id,
    ipAddress: ip,
  });

  return period;
}

export async function registerPmbApplicant(
  input: RegisterPmbApplicantInput,
  actorUser?: { id: string; role: string } | null,
  ip?: string
) {
  const period = await prisma.pmbPeriod.findUnique({
    where: { id: input.period_id },
  });
  const now = new Date();
  if (!period || !period.isActive || now < period.openAt || now > period.closeAt) {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'Gelombang PMB tidak aktif atau sudah tutup');
  }

  const prodi1 = await prisma.programStudi.findUnique({
    where: { id: input.prodi_pilihan_1_id },
    select: { id: true },
  });
  if (!prodi1) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi pilihan 1 tidak ditemukan');
  }

  // Anti-account-takeover guard: tolak jika email milik role non-peserta_umum atau user login berbeda
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    select: { id: true, primaryRole: true },
  });
  if (existingUser) {
    if (existingUser.primaryRole !== 'peserta_umum') {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        `Email ini sudah terdaftar sebagai '${existingUser.primaryRole}'`
      );
    }
    if (actorUser && actorUser.id !== existingUser.id) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        'Anda tidak dapat mendaftar PMB menggunakan email akun pengguna lain'
      );
    }
  }

  let growthPartnerUserId: string | null = null;
  if (input.referral_code) {
    const referrer = await prisma.mahasiswaProfile.findUnique({
      where: { nim: input.referral_code },
      select: { userId: true, statusAkademik: true },
    });
    if (referrer && referrer.statusAkademik === 'aktif') {
      growthPartnerUserId = referrer.userId;
    }
  }

  const biaya = Number(period.biayaPendaftaran);
  const isFree = biaya <= 0;
  const noPendaftaran = `PMB-${now.getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const orderId = `PMB-TX-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const commissionAmount = calculateGrowthPartnerCommission(biaya, Boolean(growthPartnerUserId), 5);

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const transaction = await tx.transaction.create({
      data: {
        orderId,
        userId: actorUser?.id ?? null,
        itemType: 'TUITION',
        itemId: period.id,
        amount: biaya,
        status: isFree ? 'settlement' : 'pending',
        referralCode: input.referral_code ?? null,
        growthPartnerUserId,
        commissionRatePercent: 5,
        commissionAmount,
        commissionStatus: growthPartnerUserId
          ? isFree
            ? 'NONE'
            : 'PENDING_SETTLEMENT'
          : 'NONE',
        paidAt: isFree ? now : null,
      },
    });

    const applicant = await tx.pmbApplicant.create({
      data: {
        noPendaftaran,
        userId: actorUser?.id ?? null,
        periodId: period.id,
        prodiPilihan1Id: input.prodi_pilihan_1_id,
        prodiPilihan2Id: input.prodi_pilihan_2_id ?? null,
        namaLengkap: input.nama_lengkap,
        email: input.email.toLowerCase(),
        noHp: input.no_hp,
        nik: input.nik,
        asalSekolah: input.asal_sekolah,
        isRpl: input.is_rpl,
        asalPerguruanTinggi: input.asal_perguruan_tinggi ?? null,
        ktpUrl: input.ktp_url ?? null,
        ijazahUrl: input.ijazah_url ?? null,
        pasFotoUrl: input.pas_foto_url ?? null,
        transkripRplUrl: input.transkrip_rpl_url ?? null,
        referralCode: input.referral_code ?? null,
        transactionId: transaction.id,
        status: isFree ? 'verified' : 'pending_payment',
      },
    });

    return { applicant, transaction };
  });

  await recordActivityLog({
    action: 'PMB_APPLICANT_REGISTERED',
    entityType: 'pmb_applicants',
    entityId: created.applicant.id,
    metadata: { noPendaftaran, orderId },
    ipAddress: ip,
  });

  return created;
}

export async function trackPmbApplicant(noPendaftaran: string) {
  const applicant = await prisma.pmbApplicant.findUnique({
    where: { noPendaftaran },
    select: {
      noPendaftaran: true,
      namaLengkap: true,
      status: true,
      catatanSeleksi: true,
      prodiPilihan1: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
      period: { select: { namaGelombang: true, jalur: true } },
      createdAt: true,
    },
  });
  if (!applicant) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Nomor pendaftaran PMB tidak ditemukan');
  }
  return applicant;
}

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
    include: { period: { select: { biayaDaftarUlang: true } } },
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

    const profile = await tx.mahasiswaProfile.create({
      data: {
        userId: user.id,
        nim: input.nim,
        prodiId,
        angkatan: input.angkatan,
        statusAkademik: 'aktif',
        masaRegistrasiAwal: `${input.angkatan} Ganjil`,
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
  const user = await prisma.user.findUnique({
    where: { id: actorUserId },
    select: { email: true },
  });
  if (!user) return [];

  return prisma.pmbApplicant.findMany({
    where: {
      OR: [
        { userId: actorUserId },
        { convertedUserId: actorUserId },
        { email: user.email.toLowerCase() },
      ],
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
  const [applicant, user] = await Promise.all([
    prisma.pmbApplicant.findUnique({ where: { id: applicantId } }),
    prisma.user.findUnique({ where: { id: actorUserId }, select: { email: true } }),
  ]);
  if (!applicant) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data pendaftar PMB tidak ditemukan');
  }
  const isOwner =
    applicant.userId === actorUserId ||
    (user && applicant.email.toLowerCase() === user.email.toLowerCase());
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

export async function checkoutReRegistration(
  applicantId: string,
  actorUserId: string,
  ip?: string
) {
  const [applicant, user] = await Promise.all([
    prisma.pmbApplicant.findUnique({
      where: { id: applicantId },
      include: { period: true },
    }),
    prisma.user.findUnique({ where: { id: actorUserId }, select: { email: true } }),
  ]);
  if (!applicant) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data pendaftar PMB tidak ditemukan');
  }
  const isOwner =
    applicant.userId === actorUserId ||
    (user && applicant.email.toLowerCase() === user.email.toLowerCase());
  if (!isOwner) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak melakukan daftar ulang ini');
  }
  if (applicant.status !== 'passed') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Daftar ulang hanya tersedia bagi pendaftar berstatus lulus (passed)'
    );
  }

  const amount = Number(applicant.period.biayaDaftarUlang);
  if (amount <= 0) {
    const updated = await prisma.pmbApplicant.update({
      where: { id: applicant.id },
      data: { status: 're_registered' },
    });
    return { applicant: updated, transaction: null };
  }

  const orderId = `PMB-REG-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const transaction = await tx.transaction.create({
      data: {
        orderId,
        userId: actorUserId,
        itemType: 'TUITION',
        itemId: applicant.periodId,
        amount,
        status: 'pending',
      },
    });
    const updated = await tx.pmbApplicant.update({
      where: { id: applicant.id },
      data: {
        reRegistrationTxId: transaction.id,
        status: 're_registration_pending',
      },
    });
    return { applicant: updated, transaction };
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PMB_REREGISTRATION_CHECKOUT',
    entityType: 'pmb_applicants',
    entityId: applicant.id,
    metadata: { orderId, amount },
    ipAddress: ip,
  });

  return result;
}
