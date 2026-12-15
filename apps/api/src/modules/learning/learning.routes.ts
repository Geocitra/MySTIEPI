import { Router } from 'express';
import { z } from 'zod';
import {
  BulkImportPresensiSchema,
  ControlSesiAttendanceSchema,
  CreateBahanAjarSchema,
  CreateSesiKuliahSchema,
  CreateTugasSchema,
  GradeTugasSchema,
  InitTutonTemplateSchema,
  RecordPresensiSchema,
  RescheduleSesiKuliahSchema,
  SaveBapSchema,
  SubmitTugasSchema,
  SubmitTutorFeedbackSchema,
  UpdateBahanAjarSchema,
  UpdateSesiKuliahSchema,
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
  createTugasController,
  deleteBahanAjarController,
  deleteSesiKuliahController,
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
} from './learning.controller.js';

const router = Router();
const KelasIdParamSchema = z.object({ kelasId: z.string().uuid() });

router.use(requireAuth);

router.get(
  '/admin/bap-recap',
  requireRole(['admin_akademik']),
  getAdminBapRecapController
);
router.get(
  '/admin/rescheduled-sessions',
  requireRole(['admin_akademik']),
  listAdminRescheduledSessionsController
);

// Ruang Baca Virtual (RBV) - Terbatas untuk sivitas akademik STIEPI
router.get(
  '/rbv',
  requireRole(['mahasiswa', 'dosen', 'admin_akademik']),
  listRbvBahanAjarController
);
router.post(
  '/bahan-ajar',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ body: CreateBahanAjarSchema }),
  createBahanAjarController
);
router.patch(
  '/bahan-ajar/:id',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: UuidParamSchema, body: UpdateBahanAjarSchema }),
  updateBahanAjarController
);
router.delete(
  '/bahan-ajar/:id',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: UuidParamSchema }),
  deleteBahanAjarController
);
router.post(
  '/bahan-ajar/:id/track-access',
  requireRole(['mahasiswa', 'dosen', 'admin_akademik']),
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
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: KelasIdParamSchema, body: InitTutonTemplateSchema }),
  requireKelasAccess('kelasId'),
  initTutonTemplateController
);
router.post(
  '/kelas/:kelasId/sesi',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: KelasIdParamSchema, body: CreateSesiKuliahSchema }),
  requireKelasAccess('kelasId'),
  createSesiKuliahController
);
router.patch(
  '/sesi/:id',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: UuidParamSchema, body: UpdateSesiKuliahSchema }),
  updateSesiKuliahController
);
router.delete(
  '/sesi/:id',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: UuidParamSchema }),
  deleteSesiKuliahController
);
router.post(
  '/sesi/:id/reschedule',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: UuidParamSchema, body: RescheduleSesiKuliahSchema }),
  rescheduleSesiKuliahController
);

// Presensi
router.get(
  '/kelas/:kelasId/presensi-matrix',
  requireRole(['dosen', 'admin_akademik']),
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
  requireRole(['mahasiswa', 'dosen', 'admin_akademik']),
  validateRequest({ params: KelasIdParamSchema, body: RecordPresensiSchema }),
  requireKelasAccess('kelasId'),
  recordPresensiController
);
router.get(
  '/sesi/:id/presensi',
  requireRole(['dosen', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema }),
  getSesiPresensiRosterController
);
router.post(
  '/sesi/:id/presensi/bulk',
  requireRole(['dosen', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: BulkImportPresensiSchema }),
  bulkImportSesiPresensiController
);
router.patch(
  '/sesi/:id/attendance-control',
  requireRole(['dosen', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: ControlSesiAttendanceSchema }),
  controlSesiAttendanceController
);
router.patch(
  '/sesi/:id/bap',
  requireRole(['dosen', 'admin_akademik']),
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
  requireRole(['admin_akademik', 'dosen']),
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
  requireRole(['dosen', 'admin_akademik']),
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
  requireRole(['dosen', 'admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: GradeTugasSchema }),
  gradeTugasController
);

// Evaluasi Tutor Anonim (Sesi 7)
router.get(
  '/kelas/:kelasId/tutor-feedback',
  requireRole(['mahasiswa', 'dosen', 'admin_akademik']),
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
