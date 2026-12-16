import { Router } from 'express';
import { z } from 'zod';
import {
  CreateCertificationCheckoutSchema,
  CreateTuitionBillSchema,
  MidtransWebhookSchema,
  ROLE_GROUPS,
  TRANSACTION_STATUSES,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  checkoutCertificationController,
  confirmTransactionManualController,
  createTuitionBillsController,
  getStudentBillingSummaryController,
  listAdminTransactionsController,
  listAdminTuitionTransactionsController,
  listMyCommissionsController,
  listMyTransactionsController,
  markCommissionPaidController,
  midtransWebhookController,
  sandboxSettlePublicPmbController,
  sandboxSettleTransactionController,
} from './billing.controller.js';

const router = Router();
const TransactionIdParamSchema = z.object({ transactionId: z.string().uuid() });
const OrderIdParamSchema = z.object({ orderId: z.string().trim().min(5).max(80) });
const TuitionListQuerySchema = z.object({
  status: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.enum(TRANSACTION_STATUSES).optional()
  ),
});

// Webhook Midtrans bersifat publik namun dilindungi verifikasi SHA-512 signature
router.post(
  '/webhooks/midtrans',
  validateRequest({ body: MidtransWebhookSchema }),
  midtransWebhookController
);

router.post(
  '/public/pmb/:orderId/sandbox-settle',
  validateRequest({ params: OrderIdParamSchema }),
  sandboxSettlePublicPmbController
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
  requireRole([...ROLE_GROUPS.FINANCE_ADMIN, 'admin_academy']),
  listAdminTransactionsController
);

router.get(
  '/admin/tuition',
  requireRole([...ROLE_GROUPS.FINANCE_ADMIN]),
  validateRequest({ query: TuitionListQuerySchema }),
  listAdminTuitionTransactionsController
);

router.post(
  '/admin/tuition',
  requireRole([...ROLE_GROUPS.FINANCE_ADMIN]),
  validateRequest({ body: CreateTuitionBillSchema }),
  createTuitionBillsController
);

router.patch(
  '/admin/transactions/:transactionId/confirm',
  requireRole([...ROLE_GROUPS.FINANCE_ADMIN, 'admin_academy']),
  validateRequest({ params: TransactionIdParamSchema }),
  confirmTransactionManualController
);

router.patch(
  '/admin/commissions/:transactionId/pay',
  requireRole([...ROLE_GROUPS.FINANCE_ADMIN, 'admin_academy']),
  validateRequest({ params: TransactionIdParamSchema }),
  markCommissionPaidController
);

export default router;
