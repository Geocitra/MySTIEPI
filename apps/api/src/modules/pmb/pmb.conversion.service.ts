import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { ERROR_CODES, type ClaimPmbApplicantInput } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { requestMidtransSnapToken } from '../billing/billing.service.js';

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
  const isOwner = applicant.userId === actorUserId || applicant.convertedUserId === actorUserId;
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
  const snapInfo = await requestMidtransSnapToken({
    orderId,
    grossAmount: amount,
    itemName: `Daftar Ulang PMB - ${applicant.period.namaGelombang}`,
    customerName: applicant.namaLengkap,
    customerEmail: user?.email ?? applicant.email,
  });

  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const transaction = await tx.transaction.create({
      data: {
        orderId,
        userId: actorUserId,
        itemType: 'PMB_REREGISTRATION',
        itemId: applicant.periodId,
        billingTitle: `Daftar Ulang PMB - ${applicant.period.namaGelombang}`,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        amount,
        status: 'pending',
        ...(snapInfo
          ? { midtransPayloadJson: snapInfo as unknown as Prisma.InputJsonValue }
          : {}),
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

export async function claimPmbApplicant(
  actorUserId: string,
  input: ClaimPmbApplicantInput,
  ip?: string
) {
  const [user, applicant] = await Promise.all([
    prisma.user.findUnique({ where: { id: actorUserId }, select: { id: true, email: true } }),
    prisma.pmbApplicant.findUnique({ where: { noPendaftaran: input.no_pendaftaran } }),
  ]);
  if (!user || !applicant) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data pendaftaran PMB tidak ditemukan');
  }
  if (applicant.userId && applicant.userId !== actorUserId) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Berkas PMB ini sudah terhubung dengan akun portal lain'
    );
  }
  if (
    applicant.nik !== input.nik ||
    applicant.email.toLowerCase() !== user.email.toLowerCase()
  ) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'NIK atau email tidak cocok dengan data pendaftaran PMB tersebut'
    );
  }
  if (applicant.userId === actorUserId) {
    return applicant;
  }

  const claimed = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const updated = await tx.pmbApplicant.update({
      where: { id: applicant.id },
      data: { userId: actorUserId },
    });
    if (applicant.transactionId) {
      await tx.transaction.updateMany({
        where: { id: applicant.transactionId, userId: null },
        data: { userId: actorUserId },
      });
    }
    return updated;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PMB_APPLICANT_CLAIMED',
    entityType: 'pmb_applicants',
    entityId: claimed.id,
    metadata: { noPendaftaran: claimed.noPendaftaran },
    ipAddress: ip,
  });

  return claimed;
}
