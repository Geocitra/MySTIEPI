import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type StudyServiceScheme,
  type UpdateKrsPreferencesInput,
  type UpdateTutonConsentInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { calculateKrsRegistrationFee } from './academic.krs-billing.service.js';

export {
  calculateKrsRegistrationFee,
  generateKrsRegistrationBilling,
} from './academic.krs-billing.service.js';

export async function getKrsWorkspaceMeta(actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: {
      id: true,
      nim: true,
      skemaLayanan: true,
      wilayahUjian: true,
      skemaUjian: true,
      sksMaksimal: true,
      layananStudi: true,
      prodi: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
    },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const activeTa = await prisma.tahunAkademik.findFirst({
    where: { isActive: true },
    select: { id: true, kode: true, nama: true },
  });

  const [activeEnrollments, registrationBillings] = await Promise.all([
    prisma.enrollment.findMany({
      where: {
        mahasiswaId: mhs.id,
        status: { in: ['draft', 'approved'] },
        ...(activeTa ? { kelas: { tahunAkademikId: activeTa.id } } : {}),
      },
      select: {
        id: true,
        jenisPengambilan: true,
        registrationTxId: true,
        kelas: { select: { mataKuliah: { select: { sks: true } } } },
      },
    }),
    prisma.transaction.findMany({
      where: {
        userId: actorUserId,
        itemType: 'TUITION',
        ...(activeTa ? { tahunAkademikId: activeTa.id } : {}),
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  let sksPaket = 0;
  let sksReguler = 0;
  let sksUlang = 0;
  for (const enr of activeEnrollments) {
    const sks = enr.kelas.mataKuliah.sks ?? 0;
    if (enr.jenisPengambilan === 'PAKET') sksPaket += sks;
    else if (enr.jenisPengambilan === 'ULANG') sksUlang += sks;
    else sksReguler += sks;
  }

  const totalDiambil = sksPaket + sksReguler + sksUlang;
  const maksSks = mhs.sksMaksimal;
  const sisaSks = Math.max(0, maksSks - totalDiambil);

  return {
    tahun_akademik: activeTa,
    preferences: {
      skema_layanan: mhs.skemaLayanan,
      wilayah_ujian: mhs.wilayahUjian,
      skema_ujian: mhs.skemaUjian,
      sks_maksimal: maksSks,
      layanan_studi: mhs.layananStudi,
      prodi: mhs.prodi,
    },
    sks_breakdown: {
      maks_sks: maksSks,
      sks_paket: sksPaket,
      sks_reguler: sksReguler,
      sks_ulang: sksUlang,
      total_diambil: totalDiambil,
      sisa_sks: sisaSks,
    },
    estimated_fee: calculateKrsRegistrationFee(
      mhs.skemaLayanan as StudyServiceScheme,
      activeEnrollments.map((e) => ({
        jenisPengambilan: e.jenisPengambilan,
        sks: e.kelas.mataKuliah.sks ?? 0,
      }))
    ),
    registration_billings: registrationBillings,
  };
}

export async function updateKrsPreferences(
  actorUserId: string,
  input: UpdateKrsPreferencesInput,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const updated = await prisma.mahasiswaProfile.update({
    where: { id: mhs.id },
    data: {
      wilayahUjian: input.wilayah_ujian,
      skemaUjian: input.skema_ujian,
      ...(input.skema_layanan !== undefined ? { skemaLayanan: input.skema_layanan } : {}),
    },
    select: {
      id: true,
      wilayahUjian: true,
      skemaUjian: true,
      skemaLayanan: true,
      sksMaksimal: true,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KRS_PREFERENCES_UPDATED',
    entityType: 'mahasiswa_profiles',
    entityId: updated.id,
    metadata: {
      wilayahUjian: updated.wilayahUjian,
      skemaUjian: updated.skemaUjian,
      skemaLayanan: updated.skemaLayanan,
    },
    ipAddress: ip,
  });

  return updated;
}

export async function getTutonConsentList(actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true, sksMaksimal: true, skemaLayanan: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { mahasiswaId: mhs.id, status: { in: ['draft', 'approved'] } },
    include: {
      kelas: {
        include: {
          mataKuliah: { select: { id: true, kodeMk: true, namaMk: true, sks: true } },
          tahunAkademik: { select: { id: true, kode: true, nama: true, isActive: true } },
        },
      },
      registrationTx: {
        select: { id: true, orderId: true, status: true, createdAt: true, paidAt: true },
      },
    },
    orderBy: { enrolledAt: 'desc' },
  });

  const totalSks = enrollments.reduce((sum, e) => sum + (e.kelas.mataKuliah.sks ?? 0), 0);

  return {
    sks_maksimal: mhs.sksMaksimal,
    total_sks_diambil: totalSks,
    sisa_sks: Math.max(0, mhs.sksMaksimal - totalSks),
    skema_layanan: mhs.skemaLayanan,
    items: enrollments.map((e) => ({
      enrollment_id: e.id,
      kelas_id: e.kelasId,
      nomor_billing: e.registrationTx?.orderId ?? null,
      billing_status: e.registrationTx?.status ?? null,
      tanggal_registrasi: e.registrationTx?.createdAt ?? e.enrolledAt,
      kode_mk: e.kelas.mataKuliah.kodeMk,
      nama_mk: e.kelas.mataKuliah.namaMk,
      sks: e.kelas.mataKuliah.sks,
      tahun_akademik: e.kelas.tahunAkademik.nama,
      status_mata_kuliah: e.status,
      jenis_pengambilan: e.jenisPengambilan,
      ikut_tuton: e.ikutTuton,
      tuton_activated_at: e.tutonActivatedAt,
    })),
  };
}

export async function updateTutonConsent(
  actorUserId: string,
  input: UpdateTutonConsentInput,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const ids = input.items.map((i) => i.enrollment_id);
  const enrollments = await prisma.enrollment.findMany({
    where: { id: { in: ids }, mahasiswaId: mhs.id, status: { in: ['draft', 'approved'] } },
    select: { id: true, kelasId: true, status: true, tutonActivatedAt: true },
  });
  const enrMap = new Map(enrollments.map((e) => [e.id, e]));

  for (const item of input.items) {
    if (!enrMap.has(item.enrollment_id)) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Salah satu data KRS tidak ditemukan atau bukan milik Anda'
      );
    }
  }

  const optOutEnrollments = input.items
    .filter((i) => !i.ikut_tuton)
    .map((i) => enrMap.get(i.enrollment_id)!);

  if (optOutEnrollments.length > 0) {
    const optOutIds = optOutEnrollments.map((e) => e.id);
    const optOutKelasIds = optOutEnrollments.map((e) => e.kelasId);
    const [hasSubmission, hasForumScore, hasFinalizedGrade] = await Promise.all([
      prisma.tugasSubmission.findFirst({
        where: { mahasiswaId: mhs.id, tugas: { kelasId: { in: optOutKelasIds } } },
        select: { id: true },
      }),
      prisma.forumScore.findFirst({
        where: { enrollmentId: { in: optOutIds } },
        select: { id: true },
      }),
      prisma.nilaiAkhir.findFirst({
        where: { enrollmentId: { in: optOutIds }, isFinalized: true },
        select: { id: true },
      }),
    ]);

    if (hasSubmission || hasForumScore || hasFinalizedGrade) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        'Kesediaan Tuton tidak dapat dicabut karena sudah terdapat aktivitas tugas, skor forum, atau nilai akhir pada kelas tersebut'
      );
    }
  }

  const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const now = new Date();
    const out = [];
    for (const item of input.items) {
      const current = enrMap.get(item.enrollment_id)!;
      const nextActivatedAt = !item.ikut_tuton
        ? null
        : current.status === 'approved'
          ? (current.tutonActivatedAt ?? now)
          : current.tutonActivatedAt;

      const row = await tx.enrollment.update({
        where: { id: item.enrollment_id },
        data: {
          ikutTuton: item.ikut_tuton,
          tutonActivatedAt: nextActivatedAt,
        },
        select: { id: true, ikutTuton: true, tutonActivatedAt: true, status: true },
      });
      out.push(row);
    }
    return out;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TUTON_CONSENT_UPDATED',
    entityType: 'enrollments',
    entityId: mhs.id,
    metadata: { updatedCount: updated.length },
    ipAddress: ip,
  });

  return { updated_count: updated.length, items: updated };
}

export async function acceptTataTertibForEnrollment(
  enrollmentId: string,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: { mahasiswa: { select: { userId: true } } },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data enrollment KRS tidak ditemukan');
  }
  if (existing.mahasiswa.userId !== actorUserId) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Anda tidak berhak menyetujui Tata Tertib untuk mahasiswa lain'
    );
  }
  if (existing.status !== 'approved') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Persetujuan Tata Tertib hanya berlaku untuk KRS berstatus approved'
    );
  }

  if (existing.tataTertibAcceptedAt) {
    return {
      id: existing.id,
      tataTertibAcceptedAt: existing.tataTertibAcceptedAt,
    };
  }

  const updated = await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: { tataTertibAcceptedAt: new Date() },
    select: { id: true, tataTertibAcceptedAt: true, kelasId: true },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'STUDENT_TATA_TERTIB_ACCEPTED',
    entityType: 'enrollments',
    entityId: updated.id,
    metadata: { kelasId: updated.kelasId, tataTertibAcceptedAt: updated.tataTertibAcceptedAt },
    ipAddress: ip,
  });

  return {
    id: updated.id,
    tataTertibAcceptedAt: updated.tataTertibAcceptedAt,
  };
}
