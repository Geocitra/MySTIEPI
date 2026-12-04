import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type CommissionStatus,
  type CreateCertificationCheckoutInput,
  type MidtransWebhookInput,
  type TransactionStatus,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertSkemaEnrollmentEligible } from '../certification/certification.service.js';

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

async function requestMidtransSnapToken(params: {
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

async function applyTransactionStatusInTx(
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
  }

  return { idempotent: false, transaction: updatedTx };
}

export async function createCertificationCheckout(
  actorUserId: string,
  actorRole: string,
  input: CreateCertificationCheckoutInput,
  ip?: string
) {
  const skema = await prisma.skemaSertifikasi.findUnique({
    where: { id: input.skema_id },
  });
  if (!skema || !skema.isPublished) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Skema sertifikasi tidak ditemukan');
  }

  await assertSkemaEnrollmentEligible(actorUserId, actorRole, skema);

  const existingEnrollment = await prisma.sertifikasiEnrollment.findUnique({
    where: { userId_skemaId: { userId: actorUserId, skemaId: skema.id } },
    include: { transaction: true },
  });
  if (existingEnrollment && existingEnrollment.status === 'active') {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'Anda sudah terdaftar aktif pada skema ini');
  }

  const sandboxEnabled = env.NODE_ENV !== 'production';
  if (
    existingEnrollment &&
    existingEnrollment.status === 'pending_payment' &&
    existingEnrollment.transaction &&
    existingEnrollment.transaction.status === 'pending'
  ) {
    const cachedSnap = (existingEnrollment.transaction.midtransPayloadJson ?? null) as {
      snap_token?: string;
      redirect_url?: string;
    } | null;
    return {
      transaction: existingEnrollment.transaction,
      enrollment: existingEnrollment,
      payment: {
        mode: cachedSnap?.snap_token ? 'midtrans_snap' : 'manual_or_sandbox',
        snap_token: cachedSnap?.snap_token,
        redirect_url: cachedSnap?.redirect_url,
        sandbox_enabled: sandboxEnabled,
      } satisfies PaymentInstructionDto,
    };
  }

  const actorUser = await prisma.user.findUnique({
    where: { id: actorUserId },
    select: { namaLengkap: true, email: true },
  });

  let growthPartnerUserId: string | null = null;
  if (input.referral_code) {
    const referrer = await prisma.mahasiswaProfile.findUnique({
      where: { nim: input.referral_code },
      select: { userId: true, statusAkademik: true },
    });
    if (
      referrer &&
      referrer.statusAkademik === 'aktif' &&
      referrer.userId !== actorUserId
    ) {
      growthPartnerUserId = referrer.userId;
    }
  }

  const amount = Number(skema.biaya);
  const isFree = amount <= 0;
  const orderId = `STIEPI-${Date.now()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const commissionAmount = calculateGrowthPartnerCommission(amount, Boolean(growthPartnerUserId), 5);

  const snapInfo = isFree
    ? null
    : await requestMidtransSnapToken({
        orderId,
        grossAmount: amount,
        itemName: skema.namaSkema,
        customerName: actorUser?.namaLengkap,
        customerEmail: actorUser?.email,
      });

  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const transaction = await tx.transaction.create({
      data: {
        orderId,
        userId: actorUserId,
        itemType: 'CERTIFICATION',
        itemId: skema.id,
        amount,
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
        ...(snapInfo ? { midtransPayloadJson: snapInfo as unknown as Prisma.InputJsonValue } : {}),
        paidAt: isFree ? new Date() : null,
      },
    });

    const enrollment = await tx.sertifikasiEnrollment.upsert({
      where: { userId_skemaId: { userId: actorUserId, skemaId: skema.id } },
      update: {
        transactionId: transaction.id,
        referralCode: input.referral_code ?? null,
        status: isFree ? 'active' : 'pending_payment',
        activatedAt: isFree ? new Date() : null,
      },
      create: {
        userId: actorUserId,
        skemaId: skema.id,
        transactionId: transaction.id,
        referralCode: input.referral_code ?? null,
        status: isFree ? 'active' : 'pending_payment',
        activatedAt: isFree ? new Date() : null,
      },
    });

    if (isFree && skema.programKind === 'PELATIHAN') {
      await tx.trainingAttendance.upsert({
        where: { enrollmentId: enrollment.id },
        update: {},
        create: {
          enrollmentId: enrollment.id,
          userId: actorUserId,
          skemaId: skema.id,
          status: 'registered',
        },
      });
    }

    return { transaction, enrollment };
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'CHECKOUT_CREATED',
    entityType: 'transactions',
    entityId: result.transaction.id,
    metadata: { orderId, amount, isFree },
    ipAddress: ip,
  });

  return {
    ...result,
    payment: {
      mode: isFree ? 'free' : snapInfo ? 'midtrans_snap' : 'manual_or_sandbox',
      snap_token: snapInfo?.snap_token,
      redirect_url: snapInfo?.redirect_url,
      sandbox_enabled: sandboxEnabled,
    } satisfies PaymentInstructionDto,
  };
}

export async function handleMidtransWebhook(
  input: MidtransWebhookInput,
  ip?: string
) {
  if (!env.MIDTRANS_SERVER_KEY) {
    throw new AppError(
      503,
      ERROR_CODES.INTERNAL_ERROR,
      'Konfigurasi MIDTRANS_SERVER_KEY belum tersedia'
    );
  }

  const isValidSig = verifyMidtransSignature({
    orderId: input.order_id,
    statusCode: input.status_code,
    grossAmount: input.gross_amount,
    serverKey: env.MIDTRANS_SERVER_KEY,
    signatureKey: input.signature_key,
  });

  if (!isValidSig) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Signature webhook Midtrans tidak valid');
  }

  const mappedStatus = mapMidtransStatus(input.transaction_status, input.fraud_status);

  const outcome = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.transaction.findUnique({
      where: { orderId: input.order_id },
    });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Transaksi tidak ditemukan');
    }

    return applyTransactionStatusInTx(
      tx,
      existing,
      mappedStatus,
      input.payment_type ?? existing.paymentType,
      input as unknown as Prisma.InputJsonValue
    );
  });

  await recordActivityLog({
    userId: outcome.transaction.userId,
    action: 'MIDTRANS_WEBHOOK_PROCESSED',
    entityType: 'transactions',
    entityId: outcome.transaction.id,
    metadata: {
      orderId: input.order_id,
      status: mappedStatus,
      idempotent: outcome.idempotent,
    },
    ipAddress: ip,
  });

  return outcome;
}

export async function confirmTransactionManual(
  transactionId: string,
  actorUserId: string,
  ip?: string
) {
  const outcome = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.transaction.findUnique({
      where: { id: transactionId },
    });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Transaksi tidak ditemukan');
    }
    if (existing.status === 'settlement') {
      return { idempotent: true, transaction: existing };
    }
    if (existing.status !== 'pending') {
      throw new AppError(
        409,
        ERROR_CODES.INVALID_STATE_TRANSITION,
        `Transaksi berstatus '${existing.status}' tidak dapat dikonfirmasi`
      );
    }

    return applyTransactionStatusInTx(tx, existing, 'settlement', 'manual_transfer', {
      confirmedBy: actorUserId,
      confirmedAt: new Date().toISOString(),
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TRANSACTION_CONFIRMED_MANUAL',
    entityType: 'transactions',
    entityId: outcome.transaction.id,
    metadata: { idempotent: outcome.idempotent },
    ipAddress: ip,
  });

  return outcome;
}

export async function sandboxSettleTransaction(
  transactionId: string,
  actorUserId: string,
  ip?: string
) {
  if (env.NODE_ENV === 'production') {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Simulasi pembayaran sandbox tidak diizinkan pada mode produksi'
    );
  }

  const outcome = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.transaction.findUnique({
      where: { id: transactionId },
    });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Transaksi tidak ditemukan');
    }
    if (existing.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak melunasi transaksi ini');
    }
    if (existing.status === 'settlement') {
      return { idempotent: true, transaction: existing };
    }
    if (existing.status !== 'pending') {
      throw new AppError(
        409,
        ERROR_CODES.INVALID_STATE_TRANSITION,
        `Transaksi berstatus '${existing.status}' tidak dapat disimulasikan`
      );
    }

    return applyTransactionStatusInTx(tx, existing, 'settlement', 'sandbox_simulation', {
      simulatedBy: actorUserId,
      simulatedAt: new Date().toISOString(),
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TRANSACTION_SANDBOX_SETTLED',
    entityType: 'transactions',
    entityId: outcome.transaction.id,
    metadata: { idempotent: outcome.idempotent },
    ipAddress: ip,
  });

  return outcome;
}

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
  const tx = await prisma.transaction.findUnique({ where: { id: transactionId } });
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

  const updated = await prisma.transaction.update({
    where: { id: transactionId },
    data: { commissionStatus: 'PAID' },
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
