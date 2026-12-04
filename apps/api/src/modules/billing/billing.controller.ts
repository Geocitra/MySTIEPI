import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type CreateCertificationCheckoutInput,
  type MidtransWebhookInput,
  type TransactionStatus,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as billingService from './billing.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function checkoutCertificationController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await billingService.createCertificationCheckout(
    actor.id,
    actor.role,
    req.body as CreateCertificationCheckoutInput,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Checkout transaksi dibuat', data });
}

export async function midtransWebhookController(req: Request, res: Response): Promise<Response> {
  const data = await billingService.handleMidtransWebhook(
    req.body as MidtransWebhookInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Webhook diproses', data });
}

export async function listMyTransactionsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await billingService.listMyTransactions(actor.id);
  return sendSuccess(res, { message: 'Riwayat transaksi Anda', data });
}

export async function listMyCommissionsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await billingService.listMyGrowthPartnerCommissions(actor.id);
  return sendSuccess(res, { message: 'Riwayat komisi Growth Partner Anda', data });
}

export async function listAdminTransactionsController(
  req: Request,
  res: Response
): Promise<Response> {
  const status =
    typeof req.query.status === 'string' ? (req.query.status as TransactionStatus) : undefined;
  const data = await billingService.listAdminCertificationTransactions(status);
  return sendSuccess(res, { message: 'Daftar transaksi pelatihan & sertifikasi', data });
}

export async function markCommissionPaidController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await billingService.markCommissionPaid(
    req.params.transactionId as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Komisi Growth Partner ditandai sudah dibayar', data });
}

export async function confirmTransactionManualController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await billingService.confirmTransactionManual(
    req.params.transactionId as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Pembayaran transaksi berhasil dikonfirmasi lunas', data });
}

export async function sandboxSettleTransactionController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await billingService.sandboxSettleTransaction(
    req.params.transactionId as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Pembayaran sandbox berhasil diselesaikan', data });
}

export async function getStudentBillingSummaryController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await billingService.getStudentBillingSummary(actor.id);
  return sendSuccess(res, { message: 'Ringkasan billing dan riwayat pembayaran', data });
}
