import { z } from 'zod';

export const TRANSACTION_ITEM_TYPES = [
  'CERTIFICATION',
  'ACADEMY_COURSE',
  'TUITION',
  'PMB_REGISTRATION',
  'PMB_REREGISTRATION',
] as const;
export type TransactionItemType = (typeof TRANSACTION_ITEM_TYPES)[number];

export const TRANSACTION_STATUSES = [
  'pending',
  'settlement',
  'expire',
  'cancel',
  'deny',
  'refund',
] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const COMMISSION_STATUSES = [
  'NONE',
  'PENDING_SETTLEMENT',
  'ELIGIBLE',
  'CANCELLED_REFUND',
  'PAID',
] as const;
export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];

export const CreateCertificationCheckoutSchema = z.object({
  skema_id: z.string().uuid(),
  referral_code: z.string().trim().min(3).max(30).optional(),
});

export const CreateTuitionBillSchema = z.object({
  tahun_akademik_id: z.string().uuid(),
  billing_title: z.string().trim().min(5, 'Judul tagihan minimal 5 karakter').max(160),
  amount: z.coerce.number().positive('Nominal tagihan harus lebih dari 0').max(100_000_000),
  due_date: z.coerce.date(),
  user_id: z.string().uuid().optional(),
  prodi_id: z.string().uuid().optional(),
  angkatan: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const MidtransWebhookSchema = z.object({
  order_id: z.string().trim().min(5).max(100),
  status_code: z.string().trim().min(1).max(10),
  gross_amount: z.string().trim().min(1).max(30),
  signature_key: z.string().trim().min(10).max(256),
  transaction_status: z.string().trim().min(1).max(40),
  fraud_status: z.string().trim().max(40).optional(),
  payment_type: z.string().trim().max(40).optional(),
});

export type CreateCertificationCheckoutInput = z.infer<typeof CreateCertificationCheckoutSchema>;
export type CreateTuitionBillInput = z.infer<typeof CreateTuitionBillSchema>;
export type MidtransWebhookInput = z.infer<typeof MidtransWebhookSchema>;
