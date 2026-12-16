import { Router } from 'express';
import { z } from 'zod';
import {
  BatchScoreForumSchema,
  ReopenNilaiSchema,
  ROLE_GROUPS,
  UpsertNilaiAkhirSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { requireKelasAccess } from '../../shared/middlewares/ownership.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  downloadMyLkamPdfController,
  finalizeNilaiAkhirController,
  getDiscussionParticipantsForGradingController,
  getGraduationReadinessController,
  getMyIpsController,
  getMyLkamController,
  getStudentClassGradingSummaryController,
  getSuggestedGradesController,
  reopenNilaiAkhirController,
  upsertDiscussionScoresController,
  upsertNilaiAkhirController,
} from './grading.controller.js';

const router = Router();
const EnrollmentIdParamSchema = z.object({ enrollmentId: z.string().uuid() });
const KelasIdParamSchema = z.object({ kelasId: z.string().uuid() });
const DiscussionGradeParamSchema = z.object({
  kelasId: z.string().uuid(),
  discussionId: z.string().uuid(),
});

router.use(requireAuth);

router.get('/lkam/me', requireRole(['mahasiswa']), getMyLkamController);
router.get('/lkam/me/pdf', requireRole(['mahasiswa']), downloadMyLkamPdfController);
router.get('/ips/me', requireRole(['mahasiswa']), getMyIpsController);
router.get('/graduation-readiness/me', requireRole(['mahasiswa']), getGraduationReadinessController);
router.get(
  '/kelas/:kelasId/me',
  requireRole(['mahasiswa']),
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  getStudentClassGradingSummaryController
);

router.get(
  '/enrollments/:enrollmentId/suggested',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: EnrollmentIdParamSchema }),
  getSuggestedGradesController
);

router.put(
  '/enrollments/:enrollmentId/nilai',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: EnrollmentIdParamSchema, body: UpsertNilaiAkhirSchema }),
  upsertNilaiAkhirController
);

router.patch(
  '/nilai/:id/finalize',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema }),
  finalizeNilaiAkhirController
);

router.patch(
  '/nilai/:id/reopen',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: ReopenNilaiSchema }),
  reopenNilaiAkhirController
);

router.get(
  '/kelas/:kelasId/discussions/:discussionId/scores',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: DiscussionGradeParamSchema }),
  requireKelasAccess('kelasId'),
  getDiscussionParticipantsForGradingController
);

router.put(
  '/kelas/:kelasId/discussions/:discussionId/scores',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: DiscussionGradeParamSchema, body: BatchScoreForumSchema }),
  requireKelasAccess('kelasId'),
  upsertDiscussionScoresController
);

export default router;
