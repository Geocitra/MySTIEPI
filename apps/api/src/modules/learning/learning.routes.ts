import { Router } from 'express';
import { z } from 'zod';
import {
  BulkImportPresensiSchema,
  ControlSesiAttendanceSchema,
  CreateBahanAjarSchema,
  CreateSesiKuliahSchema,
  CreateSubModulSchema,
  CreateTugasSchema,
  GradeTugasSchema,
  InitTutonTemplateSchema,
  RecordPresensiSchema,
  RescheduleSesiKuliahSchema,
  ROLE_GROUPS,
  SaveBapSchema,
  SubmitTugasSchema,
  SubmitTutorFeedbackSchema,
  UpdateBahanAjarSchema,
  UpdateSesiKuliahSchema,
  UpdateSubModulSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { requireKelasAccess } from '../../shared/middlewares/ownership.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  bulkImportSesiPresensiController,
  controlSesiAttendanceController,
  createBahanAjarController,
  createSesiKuliahController,
  createSubModulSesiController,
  createTugasController,
  deleteBahanAjarController,
  deleteSesiKuliahController,
  deleteSubModulSesiController,
  getAdminBapRecapController,
  getKelasPresensiMatrixController,
  getMyPresensiSummaryController,
  getMySubmissionController,
  getSesiPresensiRosterController,
  gradeTugasController,
  getTutorFeedbackController,
  initTutonTemplateController,
  listAdminRescheduledSessionsController,
  listRbvBahanAjarController,
  listSesiByKelasController,
  listSubmissionsByTugasController,
  listTugasByKelasController,
  recordPresensiController,
  rescheduleSesiKuliahController,
  saveSesiBapController,
  submitTugasController,
  submitTutorFeedbackController,
  trackBahanAjarAccessController,
  updateBahanAjarController,
  updateSesiKuliahController,
  updateSubModulSesiController,
} from './learning.controller.js';

const router = Router();
const KelasIdParamSchema = z.object({ kelasId: z.string().uuid() });

router.use(requireAuth);

router.get(
  '/admin/bap-recap',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  getAdminBapRecapController
);
router.get(
  '/admin/rescheduled-sessions',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  listAdminRescheduledSessionsController
);

// Ruang Baca Virtual (RBV) - Terbatas untuk sivitas akademik STIEPI
router.get(
  '/rbv',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  listRbvBahanAjarController
);
router.post(
  '/bahan-ajar',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ body: CreateBahanAjarSchema }),
  createBahanAjarController
);
router.patch(
  '/bahan-ajar/:id',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: UpdateBahanAjarSchema }),
  updateBahanAjarController
);
router.delete(
  '/bahan-ajar/:id',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema }),
  deleteBahanAjarController
);
router.post(
  '/bahan-ajar/:id/track-access',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  validateRequest({ params: UuidParamSchema }),
  trackBahanAjarAccessController
);

// Sesi Kuliah per Kelas
router.get(
  '/kelas/:kelasId/sesi',
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  listSesiByKelasController
);
router.post(
  '/kelas/:kelasId/init-tuton-template',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: KelasIdParamSchema, body: InitTutonTemplateSchema }),
  requireKelasAccess('kelasId'),
  initTutonTemplateController
);
router.post(
  '/kelas/:kelasId/sesi',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: KelasIdParamSchema, body: CreateSesiKuliahSchema }),
  requireKelasAccess('kelasId'),
  createSesiKuliahController
);
router.patch(
  '/sesi/:id',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: UpdateSesiKuliahSchema }),
  updateSesiKuliahController
);
router.delete(
  '/sesi/:id',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema }),
  deleteSesiKuliahController
);
router.post(
  '/sesi/:id/reschedule',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: RescheduleSesiKuliahSchema }),
  rescheduleSesiKuliahController
);
router.post(
  '/sesi/:id/sub-moduls',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: CreateSubModulSchema }),
  createSubModulSesiController
);
router.patch(
  '/sub-moduls/:id',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: UpdateSubModulSchema }),
  updateSubModulSesiController
);
router.delete(
  '/sub-moduls/:id',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema }),
  deleteSubModulSesiController
);

// Presensi
router.get(
  '/kelas/:kelasId/presensi-matrix',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  getKelasPresensiMatrixController
);
router.get(
  '/kelas/:kelasId/presensi/me',
  requireRole(['mahasiswa']),
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  getMyPresensiSummaryController
);
router.post(
  '/kelas/:kelasId/presensi',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  validateRequest({ params: KelasIdParamSchema, body: RecordPresensiSchema }),
  requireKelasAccess('kelasId'),
  recordPresensiController
);
router.get(
  '/sesi/:id/presensi',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema }),
  getSesiPresensiRosterController
);
router.post(
  '/sesi/:id/presensi/bulk',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: BulkImportPresensiSchema }),
  bulkImportSesiPresensiController
);
router.patch(
  '/sesi/:id/attendance-control',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: ControlSesiAttendanceSchema }),
  controlSesiAttendanceController
);
router.patch(
  '/sesi/:id/bap',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: SaveBapSchema }),
  saveSesiBapController
);

// Tugas & Submission
router.get(
  '/kelas/:kelasId/tugas',
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  listTugasByKelasController
);
router.post(
  '/kelas/:kelasId/tugas',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: KelasIdParamSchema, body: CreateTugasSchema }),
  requireKelasAccess('kelasId'),
  createTugasController
);
router.get(
  '/tugas/:id/my-submission',
  requireRole(['mahasiswa']),
  validateRequest({ params: UuidParamSchema }),
  getMySubmissionController
);
router.get(
  '/tugas/:id/submissions',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema }),
  listSubmissionsByTugasController
);
router.post(
  '/tugas/:id/submit',
  requireRole(['mahasiswa']),
  validateRequest({ params: UuidParamSchema, body: SubmitTugasSchema }),
  submitTugasController
);
router.patch(
  '/submissions/:id/grade',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: GradeTugasSchema }),
  gradeTugasController
);

// Evaluasi Tutor Anonim (Sesi 7)
router.get(
  '/kelas/:kelasId/tutor-feedback',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  getTutorFeedbackController
);
router.post(
  '/kelas/:kelasId/tutor-feedback',
  requireRole(['mahasiswa']),
  validateRequest({ params: KelasIdParamSchema, body: SubmitTutorFeedbackSchema }),
  requireKelasAccess('kelasId'),
  submitTutorFeedbackController
);

export default router;
