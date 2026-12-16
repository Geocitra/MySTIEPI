import { Router } from 'express';
import { z } from 'zod';
import {
  CreateBankSoalSchema,
  CreateExamSchema,
  GradeAssessorAttemptSchema,
  ROLE_GROUPS,
  SaveExamAnswerSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { requireKelasAccess } from '../../shared/middlewares/ownership.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  createBankSoalController,
  createExamController,
  deleteBankSoalController,
  getExamAttemptReviewDetailController,
  listBankSoalsController,
  listExamAttemptsController,
  listExamsByKelasController,
  listExamsByPmbPeriodController,
  listExamsBySkemaController,
  reviewAssessorAttemptController,
  saveExamAnswerController,
  startExamAttemptController,
  submitExamAttemptController,
} from './exam.controller.js';

const router = Router();
const KelasIdParamSchema = z.object({ kelasId: z.string().uuid() });
const SkemaIdParamSchema = z.object({ skemaId: z.string().uuid() });
const PmbPeriodIdParamSchema = z.object({ periodId: z.string().uuid() });

router.use(requireAuth);

router.get(
  '/kelas/:kelasId',
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  listExamsByKelasController
);

router.get(
  '/skema/:skemaId',
  validateRequest({ params: SkemaIdParamSchema }),
  listExamsBySkemaController
);

router.get(
  '/pmb-period/:periodId',
  validateRequest({ params: PmbPeriodIdParamSchema }),
  listExamsByPmbPeriodController
);

router.get(
  '/:id/attempts',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy', 'dosen', 'instruktur_asesor']),
  validateRequest({ params: UuidParamSchema }),
  listExamAttemptsController
);

router.get(
  '/bank-soal',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy', 'dosen', 'instruktur_asesor']),
  listBankSoalsController
);

router.post(
  '/bank-soal',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy', 'dosen', 'instruktur_asesor']),
  validateRequest({ body: CreateBankSoalSchema }),
  createBankSoalController
);

router.delete(
  '/bank-soal/:id',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy', 'dosen', 'instruktur_asesor']),
  validateRequest({ params: UuidParamSchema }),
  deleteBankSoalController
);

router.post(
  '/',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy', 'dosen', 'instruktur_asesor']),
  validateRequest({ body: CreateExamSchema }),
  createExamController
);

router.post(
  '/:id/start',
  requireRole(['mahasiswa', 'peserta_umum']),
  validateRequest({ params: UuidParamSchema }),
  startExamAttemptController
);

router.patch(
  '/attempts/:id/answer',
  requireRole(['mahasiswa', 'peserta_umum']),
  validateRequest({ params: UuidParamSchema, body: SaveExamAnswerSchema }),
  saveExamAnswerController
);

router.post(
  '/attempts/:id/submit',
  requireRole(['mahasiswa', 'peserta_umum']),
  validateRequest({ params: UuidParamSchema }),
  submitExamAttemptController
);

router.get(
  '/attempts/:id/review-detail',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy', 'dosen', 'instruktur_asesor']),
  validateRequest({ params: UuidParamSchema }),
  getExamAttemptReviewDetailController
);

router.patch(
  '/attempts/:id/review',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy', 'dosen', 'instruktur_asesor']),
  validateRequest({ params: UuidParamSchema, body: GradeAssessorAttemptSchema }),
  reviewAssessorAttemptController
);

export default router;
