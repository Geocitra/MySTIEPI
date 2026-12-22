import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type CreatePmbPeriodInput,
  type PmbStatus,
  type RegisterPmbApplicantInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import {
  calculateGrowthPartnerCommission,
  requestMidtransSnapToken,
} from '../billing/billing.service.js';

const VALID_PMB_TRANSITIONS: Record<PmbStatus, readonly PmbStatus[]> = {
  pending_payment: ['verified', 'rejected'],
  verified: ['revision_needed', 'selection_test', 'passed', 'rejected'],
  revision_needed: ['verified', 'rejected'],
  selection_test: ['passed', 'rejected'],
  passed: ['re_registration_pending', 're_registered', 'converted', 'rejected'],
  re_registration_pending: ['passed', 're_registered', 'rejected'],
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

export async function listAllPmbPeriods() {
  return prisma.pmbPeriod.findMany({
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
    select: { id: true, isActive: true },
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
    select: { id: true, isActive: true },
  });
  if (!prodi1 || !prodi1.isActive) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi pilihan 1 tidak ditemukan atau non-aktif');
  }
  if (input.prodi_pilihan_2_id) {
    const prodi2 = await prisma.programStudi.findUnique({
      where: { id: input.prodi_pilihan_2_id },
      select: { id: true, isActive: true },
    });
    if (!prodi2 || !prodi2.isActive) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi pilihan 2 tidak ditemukan atau non-aktif');
    }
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

  const snapInfo = isFree
    ? null
    : await requestMidtransSnapToken({
        orderId,
        grossAmount: biaya,
        itemName: `Pendaftaran PMB - ${period.namaGelombang}`,
        customerName: input.nama_lengkap,
        customerEmail: input.email.toLowerCase(),
      });

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const transaction = await tx.transaction.create({
      data: {
        orderId,
        userId: actorUser?.id ?? null,
        itemType: 'PMB_REGISTRATION',
        itemId: period.id,
        billingTitle: `Pendaftaran PMB - ${period.namaGelombang}`,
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
        ...(snapInfo
          ? { midtransPayloadJson: snapInfo as unknown as Prisma.InputJsonValue }
          : {}),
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

