import { Router } from 'express';
import { z } from 'zod';
import {
  AssignSkemaAssessorSchema,
  CreateSkemaSertifikasiSchema,
  EnrollSertifikasiSchema,
  ExternalSyncCertificateSchema,
  ListCertificatesManageQuerySchema,
  RecordTrainingAttendanceSchema,
  ReviewPraAsesmenSchema,
  RevokeCertificateSchema,
  SubmitPraAsesmenSchema,
  UpdateSkemaSertifikasiSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  assignSkemaAssessorController,
  createSkemaController,
  downloadCertificatePdfController,
  enrollSertifikasiController,
  getAcademyOverviewController,
  getAssessorOverviewController,
  getFourAssetsController,
  issueCertificateController,
  listAllSkemasAdminController,
  listCertificatesAdminController,
  listMyAssessorSkemasController,
  listMyCertificatesController,
  listMyEnrollmentsController,
  listPublishedSkemasController,
  listSkemaAssessorsController,
  listSkemaEnrollmentsController,
  recordTrainingAttendanceController,
  removeSkemaAssessorController,
  reviewPraAsesmenController,
  revokeCertificateController,
  submitPraAsesmenController,
  syncExternalCertificateController,
  togglePublishSkemaController,
  updateSkemaController,
  verifyCertificatePublicController,
} from './certification.controller.js';

const router = Router();
const TokenParamSchema = z.object({ token: z.string().uuid() });
const AttemptIdParamSchema = z.object({ attemptId: z.string().uuid() });
const SkemaAssessorParamSchema = z.object({ id: z.string().uuid(), userId: z.string().uuid() });
const TogglePublishSkemaSchema = z.object({ is_published: z.boolean() });

// Public endpoints (Katalog & QR Verification)
router.get('/skemas', listPublishedSkemasController);
router.get(
  '/verify/:token',
  validateRequest({ params: TokenParamSchema }),
  verifyCertificatePublicController
);
router.post(
  '/external-sync',
  validateRequest({ body: ExternalSyncCertificateSchema }),
  syncExternalCertificateController
);

// Protected endpoints
router.use(requireAuth);

router.get('/me', listMyCertificatesController);

router.get(
  '/:id/pdf',
  validateRequest({ params: UuidParamSchema }),
  downloadCertificatePdfController
);

router.get(
  '/enrollments/me',
  requireRole(['mahasiswa', 'peserta_umum']),
  listMyEnrollmentsController
);

router.get(
  '/skemas/manage',
  requireRole(['admin_academy', 'admin_akademik']),
  listAllSkemasAdminController
);

router.patch(
  '/skemas/:id/publish',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: TogglePublishSkemaSchema }),
  togglePublishSkemaController
);

router.post(
  '/skemas',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ body: CreateSkemaSertifikasiSchema }),
  createSkemaController
);

router.patch(
  '/skemas/:id',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: UpdateSkemaSertifikasiSchema }),
  updateSkemaController
);

router.get(
  '/skemas/:id/assessors',
  requireRole(['admin_academy', 'admin_akademik', 'instruktur_asesor']),
  validateRequest({ params: UuidParamSchema }),
  listSkemaAssessorsController
);

router.post(
  '/skemas/:id/assessors',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: AssignSkemaAssessorSchema }),
  assignSkemaAssessorController
);

router.delete(
  '/skemas/:id/assessors/:userId',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ params: SkemaAssessorParamSchema }),
  removeSkemaAssessorController
);

router.get(
  '/manage/certificates',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ query: ListCertificatesManageQuerySchema }),
  listCertificatesAdminController
);

router.get(
  '/manage/overview',
  requireRole(['admin_academy', 'admin_akademik']),
  getAcademyOverviewController
);

router.post(
  '/enroll',
  requireRole(['mahasiswa', 'peserta_umum']),
  validateRequest({ body: EnrollSertifikasiSchema }),
  enrollSertifikasiController
);

router.post(
  '/attempts/:attemptId/issue',
  requireRole(['mahasiswa', 'peserta_umum', 'admin_academy', 'instruktur_asesor']),
  validateRequest({ params: AttemptIdParamSchema }),
  issueCertificateController
);

router.patch(
  '/:id/revoke',
  requireRole(['admin_academy', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: RevokeCertificateSchema }),
  revokeCertificateController
);

router.get(
  '/skemas/:id/enrollments',
  requireRole(['instruktur_asesor', 'admin_academy', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema }),
  listSkemaEnrollmentsController
);

router.post(
  '/enrollments/:id/attendance',
  requireRole(['instruktur_asesor', 'admin_academy', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: RecordTrainingAttendanceSchema }),
  recordTrainingAttendanceController
);

router.get(
  '/assessor/skemas/me',
  requireRole(['instruktur_asesor', 'admin_academy', 'admin_akademik']),
  listMyAssessorSkemasController
);

router.get(
  '/assessor/overview',
  requireRole(['instruktur_asesor', 'admin_academy', 'admin_akademik']),
  getAssessorOverviewController
);

router.post(
  '/enrollments/:id/pra-asesmen',
  requireRole(['mahasiswa', 'peserta_umum']),
  validateRequest({ params: UuidParamSchema, body: SubmitPraAsesmenSchema }),
  submitPraAsesmenController
);

router.patch(
  '/enrollments/:id/pra-asesmen/review',
  requireRole(['instruktur_asesor', 'admin_academy', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: ReviewPraAsesmenSchema }),
  reviewPraAsesmenController
);

router.get(
  '/four-assets/me',
  requireRole(['mahasiswa']),
  getFourAssetsController
);

export default router;
