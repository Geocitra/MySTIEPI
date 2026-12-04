import { Router } from 'express';
import { z } from 'zod';
import {
  ControlSesiAttendanceSchema,
  CreateBahanAjarSchema,
  CreateSesiKuliahSchema,
  CreateTugasSchema,
  GradeTugasSchema,
  RecordPresensiSchema,
  SaveBapSchema,
  SubmitTugasSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { requireKelasAccess } from '../../shared/middlewares/ownership.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  controlSesiAttendanceController,
  createBahanAjarController,
  createSesiKuliahController,
  createTugasController,
  getAdminBapRecapController,
  getMyPresensiSummaryController,
  getMySubmissionController,
  getSesiPresensiRosterController,
  gradeTugasController,
  listRbvBahanAjarController,
  listSesiByKelasController,
  listSubmissionsByTugasController,
  listTugasByKelasController,
  recordPresensiController,
  saveSesiBapController,
  submitTugasController,
} from './learning.controller.js';

const router = Router();
const KelasIdParamSchema = z.object({ kelasId: z.string().uuid() });

router.use(requireAuth);

router.get(
  '/admin/bap-recap',
  requireRole(['admin_akademik']),
  getAdminBapRecapController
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

// Sesi Kuliah per Kelas
router.get(
  '/kelas/:kelasId/sesi',
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  listSesiByKelasController
);
router.post(
  '/kelas/:kelasId/sesi',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: KelasIdParamSchema, body: CreateSesiKuliahSchema }),
  requireKelasAccess('kelasId'),
  createSesiKuliahController
);

// Presensi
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

export default router;
