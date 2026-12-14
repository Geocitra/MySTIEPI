import type { Prisma } from '@prisma/client';
import { ERROR_CODES, type StudyServiceScheme } from '@mystiepi/shared';
import crypto from 'node:crypto';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { requestMidtransSnapToken } from '../billing/billing.helpers.js';

export function calculateKrsRegistrationFee(
  skemaLayanan: StudyServiceScheme,
  enrollments: Array<{ jenisPengambilan: string; sks: number }>
): number {
  const ulangSks = enrollments
    .filter((e) => e.jenisPengambilan === 'ULANG')
    .reduce((sum, e) => sum + e.sks, 0);
  const nonUlang = enrollments.filter((e) => e.jenisPengambilan !== 'ULANG');
  const totalSks = enrollments.reduce((sum, e) => sum + e.sks, 0);

  if (skemaLayanan === 'SIPAS_NON_TTM') {
    const basePaket = nonUlang.length > 0 ? 1_300_000 : 0;
    return basePaket + ulangSks * 150_000;
  }
  if (skemaLayanan === 'SIPAS_TTM') {
    const basePaket = nonUlang.length > 0 ? 1_750_000 : 0;
    return basePaket + ulangSks * 150_000;
  }
  return totalSks * 150_000;
}

export async function generateKrsRegistrationBilling(actorUserId: string, ip?: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: {
      id: true,
      nim: true,
      skemaLayanan: true,
      wilayahUjian: true,
      skemaUjian: true,
      user: { select: { namaLengkap: true, email: true } },
    },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }
  if (!mhs.wilayahUjian || !mhs.skemaUjian) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Tentukan Wilayah Ujian dan Skema Ujian terlebih dahulu sebelum menerbitkan Billing Registrasi'
    );
  }

  const activeTa = await prisma.tahunAkademik.findFirst({
    where: { isActive: true },
    select: { id: true, kode: true, nama: true },
  });
  if (!activeTa) {
    throw new AppError(409, ERROR_CODES.KRS_CLOSED, 'Tidak ada Tahun Akademik yang aktif');
  }

  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.$executeRaw`SELECT id FROM mahasiswa_profiles WHERE id = ${mhs.id}::uuid FOR UPDATE`;

    const enrollments = await tx.enrollment.findMany({
      where: {
        mahasiswaId: mhs.id,
        status: { in: ['draft', 'approved'] },
        kelas: { tahunAkademikId: activeTa.id },
      },
      include: {
        kelas: { select: { mataKuliah: { select: { sks: true } } } },
        registrationTx: {
          select: { id: true, orderId: true, status: true, amount: true, dueDate: true },
        },
      },
    });

    const billable = enrollments.filter((e) => e.registrationTx?.status !== 'settlement');
    if (billable.length === 0) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Belum ada mata kuliah KRS yang perlu dibuatkan Billing Registrasi pada semester ini'
      );
    }

    const amount = calculateKrsRegistrationFee(
      mhs.skemaLayanan as StudyServiceScheme,
      billable.map((e) => ({
        jenisPengambilan: e.jenisPengambilan,
        sks: e.kelas.mataKuliah.sks ?? 0,
      }))
    );

    const existingPendingIds = Array.from(
      new Set(
        billable
          .map((e) => (e.registrationTx?.status === 'pending' ? e.registrationTx.id : null))
          .filter((id): id is string => Boolean(id))
      )
    );

    if (
      existingPendingIds.length === 1 &&
      billable.every((e) => e.registrationTxId === existingPendingIds[0])
    ) {
      const existingTx = await tx.transaction.findUnique({
        where: { id: existingPendingIds[0] },
      });
      if (existingTx && Number(existingTx.amount) === amount) {
        return {
          idempotent: true,
          transaction: existingTx,
          enrollment_count: billable.length,
        };
      }
    }

    const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const orderId = `REG-${activeTa.kode}-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    const createdTx = await tx.transaction.create({
      data: {
        orderId,
        userId: actorUserId,
        itemType: 'TUITION',
        itemId: activeTa.id,
        tahunAkademikId: activeTa.id,
        billingTitle: `Registrasi KRS ${activeTa.nama} (${mhs.skemaLayanan})`,
        dueDate,
        amount,
        status: 'pending',
      },
    });

    await tx.enrollment.updateMany({
      where: { id: { in: billable.map((e) => e.id) } },
      data: { registrationTxId: createdTx.id },
    });

    return {
      idempotent: false,
      transaction: createdTx,
      enrollment_count: billable.length,
    };
  });

  let snapInfo = (result.transaction.midtransPayloadJson ?? null) as {
    snap_token?: string;
    redirect_url?: string;
  } | null;

  if (!snapInfo?.snap_token && Number(result.transaction.amount) > 0) {
    const requested = await requestMidtransSnapToken({
      orderId: result.transaction.orderId,
      grossAmount: Number(result.transaction.amount),
      itemName: result.transaction.billingTitle ?? `Registrasi KRS ${activeTa.nama}`,
      customerName: mhs.user?.namaLengkap ?? mhs.nim,
      customerEmail: mhs.user?.email ?? `${mhs.nim}@stiepi.ac.id`,
    });
    if (requested) {
      snapInfo = requested;
      await prisma.transaction.update({
        where: { id: result.transaction.id },
        data: { midtransPayloadJson: requested as unknown as Prisma.InputJsonValue },
      });
    }
  }

  if (!result.idempotent) {
    await recordActivityLog({
      userId: actorUserId,
      action: 'KRS_BILLING_GENERATED',
      entityType: 'transactions',
      entityId: result.transaction.id,
      metadata: {
        orderId: result.transaction.orderId,
        amount: Number(result.transaction.amount),
        enrollmentCount: result.enrollment_count,
      },
      ipAddress: ip,
    });
  }

  return {
    ...result,
    payment: {
      mode:
        Number(result.transaction.amount) <= 0
          ? 'free'
          : snapInfo?.snap_token
            ? 'midtrans_snap'
            : 'manual_or_sandbox',
      snap_token: snapInfo?.snap_token,
      redirect_url: snapInfo?.redirect_url,
    },
  };
}
