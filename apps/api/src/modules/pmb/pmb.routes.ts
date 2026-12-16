import { Router } from 'express';
import { z } from 'zod';
import {
  ClaimPmbApplicantSchema,
  ConvertPmbToMahasiswaSchema,
  CreatePmbPeriodSchema,
  RegisterPmbApplicantSchema,
  ReviewPmbApplicantSchema,
  ROLE_GROUPS,
  UpdatePmbDocumentsSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { optionalAuth, requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import {
  publicFormRateLimiter,
  publicTrackingRateLimiter,
} from '../../shared/middlewares/rateLimit.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import { sendSuccess } from '../../shared/utils/response.js';
import { listProdis } from '../academic/academic.service.js';
import {
  checkoutReRegistrationController,
  claimPmbApplicantController,
  convertPmbToMahasiswaController,
  createPmbPeriodController,
  listActivePmbPeriodsController,
  listAllPmbPeriodsController,
  listMyPmbApplicationsController,
  listPmbApplicantsController,
  registerPmbApplicantController,
  reviewPmbApplicantController,
  trackPmbApplicantController,
  updatePmbDocumentsController,
} from './pmb.controller.js';

const router = Router();
const NoPendaftaranParamSchema = z.object({ noPendaftaran: z.string().trim().min(4).max(40) });

// Public endpoints
router.get('/prodi', async (_req, res) => {
  const data = await listProdis();
  return sendSuccess(res, { message: 'Daftar program studi aktif', data });
});
router.get('/periods', listActivePmbPeriodsController);
router.post(
  '/register',
  publicFormRateLimiter,
  optionalAuth,
  validateRequest({ body: RegisterPmbApplicantSchema }),
  registerPmbApplicantController
);
router.get(
  '/track/:noPendaftaran',
  publicTrackingRateLimiter,
  validateRequest({ params: NoPendaftaranParamSchema }),
  trackPmbApplicantController
);

// Authenticated applicant self-view & actions
router.get('/applicants/me', requireAuth, listMyPmbApplicationsController);
router.post(
  '/applicants/claim',
  requireAuth,
  validateRequest({ body: ClaimPmbApplicantSchema }),
  claimPmbApplicantController
);
router.patch(
  '/applicants/:id/documents',
  requireAuth,
  validateRequest({ params: UuidParamSchema, body: UpdatePmbDocumentsSchema }),
  updatePmbDocumentsController
);
router.post(
  '/applicants/:id/re-register/checkout',
  requireAuth,
  validateRequest({ params: UuidParamSchema }),
  checkoutReRegistrationController
);

// Protected Admin endpoints (Admisi & Kemahasiswaan + Super Admin)
router.use(requireAuth, requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]));

router.get('/periods/manage', listAllPmbPeriodsController);
router.get('/applicants', listPmbApplicantsController);

router.post(
  '/periods',
  validateRequest({ body: CreatePmbPeriodSchema }),
  createPmbPeriodController
);
router.patch(
  '/applicants/:id/review',
  validateRequest({ params: UuidParamSchema, body: ReviewPmbApplicantSchema }),
  reviewPmbApplicantController
);
router.post(
  '/applicants/:id/convert',
  validateRequest({ params: UuidParamSchema, body: ConvertPmbToMahasiswaSchema }),
  convertPmbToMahasiswaController
);

export default router;
