import type { Prisma } from '@prisma/client';
import { ERROR_CODES, type CreateTuitionBillInput, type TransactionStatus } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { requestMidtransSnapToken } from './billing.helpers.js';

export async function listMyTransactions(actorUserId: string) {
  return prisma.transaction.findMany({
    where: { userId: actorUserId },
    include: {
      tahunAkademik: { select: { id: true, kode: true, nama: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getStudentBillingSummary(actorUserId: string) {
  const transactions = await listMyTransactions(actorUserId);
  let activeBillTotal = 0;
  let paidBillTotal = 0;
  for (const tx of transactions) {
    const amt = Number(tx.amount);
    if (tx.status === 'pending') activeBillTotal += amt;
    else if (tx.status === 'settlement') paidBillTotal += amt;
  }
  return {
    active_bill_total: activeBillTotal,
    paid_bill_total: paidBillTotal,
    transactions,
  };
}

export async function listMyGrowthPartnerCommissions(actorUserId: string) {
  return prisma.transaction.findMany({
    where: { growthPartnerUserId: actorUserId },
    select: {
      id: true,
      orderId: true,
      itemType: true,
      amount: true,
      commissionRatePercent: true,
      commissionAmount: true,
      commissionStatus: true,
      paidAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listAdminCertificationTransactions(status?: TransactionStatus) {
  return prisma.transaction.findMany({
    where: {
      itemType: { in: ['CERTIFICATION', 'ACADEMY_COURSE'] },
      ...(status ? { status } : {}),
    },
    include: {
      user: { select: { id: true, namaLengkap: true, email: true } },
      growthPartnerUser: { select: { id: true, namaLengkap: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

export async function markCommissionPaid(
  transactionId: string,
  actorUserId: string,
  ip?: string
) {
  const updated = await prisma.$transaction(async (txClient: Prisma.TransactionClient) => {
    await txClient.$executeRaw`SELECT id FROM transactions WHERE id = ${transactionId}::uuid FOR UPDATE`;
    const tx = await txClient.transaction.findUnique({ where: { id: transactionId } });
    if (!tx) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Transaksi tidak ditemukan');
    }
    if (tx.commissionStatus !== 'ELIGIBLE') {
      throw new AppError(
        409,
        ERROR_CODES.INVALID_STATE_TRANSITION,
        `Komisi berstatus '${tx.commissionStatus}' dan hanya komisi berstatus ELIGIBLE yang dapat dicairkan`
      );
    }

    return txClient.transaction.update({
      where: { id: transactionId },
      data: { commissionStatus: 'PAID' },
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'GROWTH_PARTNER_COMMISSION_PAID',
    entityType: 'transactions',
    entityId: updated.id,
    metadata: { orderId: updated.orderId, commissionAmount: updated.commissionAmount },
    ipAddress: ip,
  });

  return updated;
}

export async function createTuitionBills(
  input: CreateTuitionBillInput,
  actorUserId: string,
  ip?: string
) {
  const ta = await prisma.tahunAkademik.findUnique({
    where: { id: input.tahun_akademik_id },
    select: { id: true, kode: true, nama: true, isActive: true },
  });
  if (!ta) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tahun akademik tidak ditemukan');
  }

  const targetStudents = await prisma.mahasiswaProfile.findMany({
    where: {
      statusAkademik: 'aktif',
      user: { isActive: true },
      ...(input.user_id ? { userId: input.user_id } : {}),
      ...(input.prodi_id ? { prodiId: input.prodi_id } : {}),
      ...(input.angkatan ? { angkatan: input.angkatan } : {}),
    },
    select: { userId: true, nim: true },
  });

  if (targetStudents.length === 0) {
    throw new AppError(
      404,
      ERROR_CODES.NOT_FOUND,
      'Tidak ditemukan mahasiswa aktif yang sesuai dengan kriteria target tagihan'
    );
  }

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existingBills = await tx.transaction.findMany({
      where: {
        userId: { in: targetStudents.map((s) => s.userId) },
        itemType: 'TUITION',
        tahunAkademikId: ta.id,
        billingTitle: input.billing_title,
        status: { in: ['pending', 'settlement'] },
      },
      select: { userId: true },
    });
    const existingUserSet = new Set(
      existingBills.map((b) => b.userId).filter((id): id is string => Boolean(id))
    );
    const toCreate = targetStudents.filter((s) => !existingUserSet.has(s.userId));

    const rows = [];
    for (const student of toCreate) {
      const orderId = `SPP-${ta.kode}-${student.nim}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const row = await tx.transaction.create({
        data: {
          orderId,
          userId: student.userId,
          itemType: 'TUITION',
          itemId: ta.id,
          billingTitle: input.billing_title,
          tahunAkademikId: ta.id,
          dueDate: input.due_date,
          amount: input.amount,
          status: 'pending',
        },
      });
      rows.push(row);
    }
    return rows;
  });

  if (input.amount > 0 && created.length > 0) {
    const userMap = new Map(
      (
        await prisma.user.findMany({
          where: { id: { in: created.map((c) => c.userId).filter((id): id is string => Boolean(id)) } },
          select: { id: true, namaLengkap: true, email: true },
        })
      ).map((u) => [u.id, u])
    );
    for (const bill of created) {
      const u = bill.userId ? userMap.get(bill.userId) : null;
      const snapInfo = await requestMidtransSnapToken({
        orderId: bill.orderId,
        grossAmount: Number(bill.amount),
        itemName: bill.billingTitle ?? input.billing_title,
        customerName: u?.namaLengkap ?? 'Mahasiswa STIEPI',
        customerEmail: u?.email ?? 'mahasiswa@stiepi.ac.id',
      });
      if (snapInfo) {
        await prisma.transaction.update({
          where: { id: bill.id },
          data: { midtransPayloadJson: snapInfo as unknown as Prisma.InputJsonValue },
        });
      }
    }
  }

  await recordActivityLog({
    userId: actorUserId,
    action: 'TUITION_BILLS_GENERATED',
    entityType: 'transactions',
    entityId: ta.id,
    metadata: {
      tahunAkademikKode: ta.kode,
      billingTitle: input.billing_title,
      createdCount: created.length,
      skippedCount: targetStudents.length - created.length,
    },
    ipAddress: ip,
  });

  return {
    total_targets: targetStudents.length,
    created_count: created.length,
    skipped_count: targetStudents.length - created.length,
    bills: created,
  };
}

export async function listAdminTuitionTransactions(status?: TransactionStatus) {
  return prisma.transaction.findMany({
    where: {
      itemType: 'TUITION',
      NOT: { orderId: { startsWith: 'PMB-' } },
      ...(status ? { status } : {}),
    },
    include: {
      tahunAkademik: { select: { id: true, kode: true, nama: true } },
      user: {
        select: {
          id: true,
          namaLengkap: true,
          email: true,
          mahasiswaProfile: { select: { nim: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 150,
  });
}

export async function expireOverdueTransactions(now = new Date()): Promise<number> {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const overdueRows = await tx.transaction.findMany({
      where: {
        status: 'pending',
        dueDate: { lt: now },
      },
      select: { id: true },
    });
    if (overdueRows.length === 0) return 0;

    const overdueIds = overdueRows.map((r) => r.id);
    const result = await tx.transaction.updateMany({
      where: {
        id: { in: overdueIds },
        status: 'pending',
      },
      data: { status: 'expire' },
    });

    await tx.pmbApplicant.updateMany({
      where: {
        reRegistrationTxId: { in: overdueIds },
        status: 're_registration_pending',
      },
      data: {
        status: 'passed',
        reRegistrationTxId: null,
      },
    });

    return result.count;
  });
}
