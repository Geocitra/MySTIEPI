import { Router } from 'express';
import { z } from 'zod';
import { ReopenNilaiSchema, UpsertNilaiAkhirSchema, UuidParamSchema } from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  finalizeNilaiAkhirController,
  getMyIpsController,
  getMyLkamController,
  getSuggestedGradesController,
  reopenNilaiAkhirController,
  upsertNilaiAkhirController,
} from './grading.controller.js';

const router = Router();
const EnrollmentIdParamSchema = z.object({ enrollmentId: z.string().uuid() });

router.use(requireAuth);

router.get('/lkam/me', requireRole(['mahasiswa']), getMyLkamController);
router.get('/ips/me', requireRole(['mahasiswa']), getMyIpsController);

router.get(
  '/enrollments/:enrollmentId/suggested',
  requireRole(['dosen', 'admin_akademik']),
  validateRequest({ params: EnrollmentIdParamSchema }),
  getSuggestedGradesController
);

router.put(
  '/enrollments/:enrollmentId/nilai',
  requireRole(['dosen', 'admin_akademik']),
  validateRequest({ params: EnrollmentIdParamSchema, body: UpsertNilaiAkhirSchema }),
  upsertNilaiAkhirController
);

router.patch(
  '/nilai/:id/finalize',
  requireRole(['dosen', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema }),
  finalizeNilaiAkhirController
);

router.patch(
  '/nilai/:id/reopen',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: ReopenNilaiSchema }),
  reopenNilaiAkhirController
);

export default router;
