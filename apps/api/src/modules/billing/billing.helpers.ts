import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { ERROR_CODES, type CommissionStatus, type TransactionStatus } from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
  signatureKey: string;
}): boolean {
  const payload = `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`;
  const expected = crypto.createHash('sha512').update(payload).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(params.signatureKey.trim().toLowerCase(), 'utf8');

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string
): TransactionStatus {
  const status = transactionStatus.toLowerCase();
  if (status === 'capture') {
    return fraudStatus?.toLowerCase() === 'challenge' ? 'pending' : 'settlement';
  }
  if (status === 'settlement') return 'settlement';
  if (status === 'expire') return 'expire';
  if (status === 'cancel') return 'cancel';
  if (status === 'deny') return 'deny';
  if (status === 'refund' || status === 'partial_refund') return 'refund';
  return 'pending';
}

export function calculateGrowthPartnerCommission(
  amount: number,
  hasValidReferrer: boolean,
  ratePercent = 5
): number {
  if (!hasValidReferrer || amount <= 0) return 0;
  return Number(((amount * ratePercent) / 100).toFixed(2));
}

export interface PaymentInstructionDto {
  mode: 'free' | 'midtrans_snap' | 'manual_or_sandbox';
  snap_token?: string;
  redirect_url?: string;
  sandbox_enabled: boolean;
}

export async function requestMidtransSnapToken(params: {
  orderId: string;
  grossAmount: number;
  itemName: string;
  customerName?: string;
  customerEmail?: string;
}): Promise<{ snap_token: string; redirect_url: string } | null> {
  if (!env.MIDTRANS_SERVER_KEY || params.grossAmount <= 0) {
    return null;
  }
  const snapBaseUrl = env.MIDTRANS_IS_PRODUCTION
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
  const authHeader = Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString('base64');

  try {
    const res = await fetch(snapBaseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: params.orderId,
          gross_amount: Math.round(params.grossAmount),
        },
        item_details: [
          {
            id: params.orderId,
            price: Math.round(params.grossAmount),
            quantity: 1,
            name: params.itemName.slice(0, 50),
          },
        ],
        customer_details: {
          first_name: params.customerName ?? 'Peserta MySTIEPI',
          email: params.customerEmail,
        },
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { token?: string; redirect_url?: string };
    if (!json.token || !json.redirect_url) return null;
    return { snap_token: json.token, redirect_url: json.redirect_url };
  } catch {
    return null;
  }
}

export async function applyTransactionStatusInTx(
  tx: Prisma.TransactionClient,
  existing: {
    id: string;
    userId: string | null;
    status: string;
    paymentType: string | null;
    paidAt: Date | null;
    growthPartnerUserId: string | null;
    commissionAmount: Prisma.Decimal;
    commissionStatus: string;
  },
  mappedStatus: TransactionStatus,
  paymentType?: string | null,
  payloadJson?: Prisma.InputJsonValue
) {
  if (existing.status === mappedStatus) {
    return { idempotent: true, transaction: existing };
  }

  let nextCommissionStatus: CommissionStatus = existing.commissionStatus as CommissionStatus;
  if (existing.growthPartnerUserId && Number(existing.commissionAmount) > 0) {
    if (mappedStatus === 'settlement') {
      nextCommissionStatus = 'ELIGIBLE';
    } else if (['refund', 'cancel', 'deny', 'expire'].includes(mappedStatus)) {
      nextCommissionStatus = 'CANCELLED_REFUND';
    }
  }

  const updatedTx = await tx.transaction.update({
    where: { id: existing.id },
    data: {
      status: mappedStatus,
      paymentType: paymentType ?? existing.paymentType,
      commissionStatus: nextCommissionStatus,
      ...(payloadJson !== undefined ? { midtransPayloadJson: payloadJson } : {}),
      paidAt: mappedStatus === 'settlement' ? new Date() : existing.paidAt,
    },
  });

  if (mappedStatus === 'settlement') {
    const pendingEnrollments = await tx.sertifikasiEnrollment.findMany({
      where: { transactionId: existing.id, status: 'pending_payment' },
      include: { skema: { select: { programKind: true } } },
    });

    if (pendingEnrollments.length > 0) {
      await tx.sertifikasiEnrollment.updateMany({
        where: { transactionId: existing.id, status: 'pending_payment' },
        data: { status: 'active', activatedAt: new Date() },
      });

      for (const enr of pendingEnrollments) {
        if (enr.skema.programKind === 'PELATIHAN') {
          await tx.trainingAttendance.upsert({
            where: { enrollmentId: enr.id },
            update: {},
            create: {
              enrollmentId: enr.id,
              userId: enr.userId,
              skemaId: enr.skemaId,
              status: 'registered',
            },
          });
        }
      }
    }

    await tx.pmbApplicant.updateMany({
      where: { transactionId: existing.id, status: 'pending_payment' },
      data: { status: 'verified' },
    });
    await tx.pmbApplicant.updateMany({
      where: { reRegistrationTxId: existing.id, status: 're_registration_pending' },
      data: { status: 're_registered' },
    });

    const settledAt = new Date();
    const regEnrollments = await tx.enrollment.findMany({
      where: { registrationTxId: existing.id, status: 'draft' },
      select: {
        id: true,
        kelasId: true,
        ikutTuton: true,
        tutonActivatedAt: true,
        kelas: {
          select: {
            namaKelas: true,
            kuota: true,
            mataKuliah: { select: { kodeMk: true, namaMk: true } },
          },
        },
      },
    });
    if (regEnrollments.length > 0 && existing.userId) {
      const overdueTuition = await tx.transaction.findFirst({
        where: {
          userId: existing.userId,
          id: { not: existing.id },
          itemType: 'TUITION',
          status: 'pending',
          dueDate: { lt: settledAt },
        },
        select: { orderId: true, billingTitle: true },
      });
      if (overdueTuition) {
        throw new AppError(
          409,
          ERROR_CODES.TUITION_UNPAID,
          `KRS tidak dapat diaktifkan sebelum tagihan SPP "${overdueTuition.billingTitle || overdueTuition.orderId}" yang telah jatuh tempo dilunasi.`
        );
      }
    }
    for (const enr of regEnrollments) {
      await tx.$executeRaw`SELECT id FROM kelas_kuliahs WHERE id = ${enr.kelasId}::uuid FOR UPDATE`;
      const approvedCount = await tx.enrollment.count({
        where: { kelasId: enr.kelasId, status: 'approved' },
      });
      if (approvedCount >= enr.kelas.kuota) {
        throw new AppError(
          409,
          ERROR_CODES.CLASS_QUOTA_FULL,
          `Kuota kelas ${enr.kelas.mataKuliah.kodeMk} (${enr.kelas.namaKelas}) sudah penuh`
        );
      }
      await tx.enrollment.update({
        where: { id: enr.id },
        data: {
          status: 'approved',
          approvedAt: settledAt,
          ...(enr.ikutTuton ? { tutonActivatedAt: enr.tutonActivatedAt ?? settledAt } : {}),
        },
      });
    }
  }

  return { idempotent: false, transaction: updatedTx };
}

