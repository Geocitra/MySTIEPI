import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { ERROR_CODES, hasAnyRole, ROLE_GROUPS, type CreateCertificationCheckoutInput, type MidtransWebhookInput } from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertSkemaEnrollmentEligible } from '../certification/certification.service.js';
import { applyTransactionStatusInTx, calculateGrowthPartnerCommission, mapMidtransStatus, requestMidtransSnapToken, verifyMidtransSignature, type PaymentInstructionDto } from './billing.helpers.js';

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
        itemType: skema.programKind === 'PELATIHAN' ? 'ACADEMY_COURSE' : 'CERTIFICATION',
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
    await tx.$executeRaw`SELECT id FROM transactions WHERE order_id = ${input.order_id} FOR UPDATE`;
    const existing = await tx.transaction.findUnique({
      where: { orderId: input.order_id },
    });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Transaksi tidak ditemukan');
    }

    const webhookAmount = Number(input.gross_amount);
    const expectedAmount = Number(existing.amount);
    if (!Number.isFinite(webhookAmount) || Math.abs(webhookAmount - expectedAmount) >= 1) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Nominal pembayaran webhook tidak sesuai dengan nilai tagihan transaksi'
      );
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
  actorRole?: string,
  ip?: string
) {
  const outcome = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.$executeRaw`SELECT id FROM transactions WHERE id = ${transactionId}::uuid FOR UPDATE`;
    const existing = await tx.transaction.findUnique({
      where: { id: transactionId },
    });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Transaksi tidak ditemukan');
    }
    if (
      ['TUITION', 'PMB_REGISTRATION', 'PMB_REREGISTRATION'].includes(existing.itemType) &&
      !hasAnyRole(actorRole, ROLE_GROUPS.FINANCE_ADMIN)
    ) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Konfirmasi pelunasan tagihan SPP/UKT hanya dapat dilakukan oleh Direktorat Keuangan (BAUK)'
      );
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
  actorRole?: string,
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
    await tx.$executeRaw`SELECT id FROM transactions WHERE id = ${transactionId}::uuid FOR UPDATE`;
    const existing = await tx.transaction.findUnique({
      where: { id: transactionId },
    });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Transaksi tidak ditemukan');
    }
    const isAdmin = hasAnyRole(actorRole, [...ROLE_GROUPS.FINANCE_ADMIN, 'admin_academy']);
    let isClaimedPmbOwner = false;
    const isPmbTx =
      existing.itemType === 'PMB_REGISTRATION' ||
      existing.itemType === 'PMB_REREGISTRATION' ||
      (existing.itemType === 'TUITION' && existing.orderId.startsWith('PMB-'));
    if (existing.userId === null && isPmbTx) {
      const pmb = await tx.pmbApplicant.findFirst({
        where: { transactionId: existing.id, userId: actorUserId },
        select: { id: true },
      });
      isClaimedPmbOwner = Boolean(pmb);
    }
    if (!isAdmin && !isClaimedPmbOwner && existing.userId !== actorUserId) {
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

export async function sandboxSettlePublicPmbTransaction(orderId: string, ip?: string) {
  if (env.NODE_ENV === 'production') {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Simulasi pembayaran sandbox tidak diizinkan pada mode produksi'
    );
  }

  const outcome = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.$executeRaw`SELECT id FROM transactions WHERE order_id = ${orderId} FOR UPDATE`;
    const existing = await tx.transaction.findUnique({
      where: { orderId },
    });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Transaksi PMB tidak ditemukan');
    }
    const isPmbTx =
      existing.itemType === 'PMB_REGISTRATION' ||
      existing.itemType === 'PMB_REREGISTRATION' ||
      (existing.itemType === 'TUITION' && existing.orderId.startsWith('PMB-'));
    if (!isPmbTx || existing.userId !== null) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Endpoint ini hanya berlaku untuk pembayaran pendaftaran PMB anonim di mode sandbox'
      );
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
      simulatedBy: 'anonymous_pmb_sandbox',
      simulatedAt: new Date().toISOString(),
    });
  });

  await recordActivityLog({
    userId: null,
    action: 'PMB_PUBLIC_SANDBOX_SETTLED',
    entityType: 'transactions',
    entityId: outcome.transaction.id,
    metadata: { orderId, idempotent: outcome.idempotent },
    ipAddress: ip,
  });

  return outcome;
}

