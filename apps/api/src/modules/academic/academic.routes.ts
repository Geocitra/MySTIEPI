import { Router } from 'express';
import {
  CreateAcademicCalendarEventSchema,
  CreateAnnouncementSchema,
  CreateKelasKuliahSchema,
  CreateMataKuliahSchema,
  CreateProdiSchema,
  CreateTahunAkademikSchema,
  EnrollKrsSchema,
  SiadakImportKrsSchema,
  UpdateEnrollmentStatusSchema,
  UpdateKelasKuliahSchema,
  UpdateProdiSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  activateTahunAkademikController,
  activateTutonController,
  createAnnouncementController,
  createCalendarEventController,
  createKelasKuliahController,
  createMataKuliahController,
  createProdiController,
  createTahunAkademikController,
  deleteCalendarEventController,
  enrollKrsController,
  getAdminOverviewController,
  getMyKrsController,
  getStudentOverviewController,
  getStudentScheduleController,
  listAnnouncementsController,
  listCalendarEventsController,
  listDosenAdviseesController,
  listEnrollmentsByKelasController,
  listKelasKuliahsController,
  listMataKuliahsController,
  listProdisController,
  listTahunAkademiksController,
  siadakImportKrsController,
  updateEnrollmentStatusController,
  updateKelasKuliahController,
  updateProdiController,
} from './academic.controller.js';

const router = Router();

router.use(requireAuth);

// Program Studi
router.get('/prodi', listProdisController);
router.post(
  '/prodi',
  requireRole(['admin_akademik']),
  validateRequest({ body: CreateProdiSchema }),
  createProdiController
);
router.patch(
  '/prodi/:id',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: UpdateProdiSchema }),
  updateProdiController
);

// Tahun Akademik
router.get('/tahun-akademik', listTahunAkademiksController);
router.post(
  '/tahun-akademik',
  requireRole(['admin_akademik']),
  validateRequest({ body: CreateTahunAkademikSchema }),
  createTahunAkademikController
);
router.patch(
  '/tahun-akademik/:id/activate',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema }),
  activateTahunAkademikController
);

// Mata Kuliah
router.get('/mata-kuliah', listMataKuliahsController);
router.post(
  '/mata-kuliah',
  requireRole(['admin_akademik']),
  validateRequest({ body: CreateMataKuliahSchema }),
  createMataKuliahController
);

// Kelas Kuliah
router.get('/kelas', listKelasKuliahsController);
router.post(
  '/kelas',
  requireRole(['admin_akademik']),
  validateRequest({ body: CreateKelasKuliahSchema }),
  createKelasKuliahController
);
router.patch(
  '/kelas/:id',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: UpdateKelasKuliahSchema }),
  updateKelasKuliahController
);

// KRS & Enrollment
router.get(
  '/admin/overview',
  requireRole(['admin_akademik']),
  getAdminOverviewController
);
router.get(
  '/pa/advisees',
  requireRole(['dosen']),
  listDosenAdviseesController
);
router.get(
  '/student/overview',
  requireRole(['mahasiswa']),
  getStudentOverviewController
);
router.get(
  '/krs/me',
  requireRole(['mahasiswa']),
  getMyKrsController
);
router.get(
  '/kelas/:id/enrollments',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: UuidParamSchema }),
  listEnrollmentsByKelasController
);
router.post(
  '/krs/enroll',
  requireRole(['mahasiswa', 'admin_akademik']),
  validateRequest({ body: EnrollKrsSchema }),
  enrollKrsController
);
router.patch(
  '/krs/:id/status',
  requireRole(['admin_akademik', 'dosen']),
  validateRequest({ params: UuidParamSchema, body: UpdateEnrollmentStatusSchema }),
  updateEnrollmentStatusController
);
router.patch(
  '/krs/:id/activate-tuton',
  requireRole(['mahasiswa']),
  validateRequest({ params: UuidParamSchema }),
  activateTutonController
);
router.post(
  '/krs/siadak-import',
  requireRole(['admin_akademik']),
  validateRequest({ body: SiadakImportKrsSchema }),
  siadakImportKrsController
);

// Pengumuman & Kalender Akademik
router.get('/announcements', listAnnouncementsController);
router.post(
  '/announcements',
  requireRole(['admin_akademik', 'admin_academy', 'dosen']),
  validateRequest({ body: CreateAnnouncementSchema }),
  createAnnouncementController
);
router.get('/calendar-events', listCalendarEventsController);
router.post(
  '/calendar-events',
  requireRole(['admin_akademik']),
  validateRequest({ body: CreateAcademicCalendarEventSchema }),
  createCalendarEventController
);
router.delete(
  '/calendar-events/:id',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema }),
  deleteCalendarEventController
);

// Penjadwalan TTM / Tuweb / Praktik Mahasiswa
router.get('/student/schedule', requireRole(['mahasiswa']), getStudentScheduleController);

export default router;
