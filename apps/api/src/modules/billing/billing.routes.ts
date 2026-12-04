import { Router } from 'express';
import { z } from 'zod';
import {
  CreateCertificationCheckoutSchema,
  MidtransWebhookSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  checkoutCertificationController,
  confirmTransactionManualController,
  getStudentBillingSummaryController,
  listAdminTransactionsController,
  listMyCommissionsController,
  listMyTransactionsController,
  markCommissionPaidController,
  midtransWebhookController,
  sandboxSettleTransactionController,
} from './billing.controller.js';

const router = Router();
const TransactionIdParamSchema = z.object({ transactionId: z.string().uuid() });

// Webhook Midtrans bersifat publik namun dilindungi verifikasi SHA-512 signature
router.post(
  '/webhooks/midtrans',
  validateRequest({ body: MidtransWebhookSchema }),
  midtransWebhookController
);

router.use(requireAuth);

router.post(
  '/checkout/certification',
  requireRole(['mahasiswa', 'peserta_umum']),
  validateRequest({ body: CreateCertificationCheckoutSchema }),
  checkoutCertificationController
);

router.get('/transactions/me', listMyTransactionsController);
router.get(
  '/student/summary',
  requireRole(['mahasiswa', 'peserta_umum']),
  getStudentBillingSummaryController
);
router.post(
  '/transactions/:transactionId/sandbox-settle',
  validateRequest({ params: TransactionIdParamSchema }),
  sandboxSettleTransactionController
);
router.get(
  '/growth-partner/commissions/me',
  requireRole(['mahasiswa']),
  listMyCommissionsController
);

router.get(
  '/admin/transactions',
  requireRole(['admin_academy', 'admin_akademik']),
  listAdminTransactionsController
);

router.patch(
  '/admin/transactions/:transactionId/confirm',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ params: TransactionIdParamSchema }),
  confirmTransactionManualController
);

router.patch(
  '/admin/commissions/:transactionId/pay',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ params: TransactionIdParamSchema }),
  markCommissionPaidController
);

export default router;
