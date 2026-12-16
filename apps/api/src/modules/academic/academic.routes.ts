import { Router } from 'express';
import {
  CreateAcademicCalendarEventSchema,
  CreateAnnouncementSchema,
  CreateKelasKuliahSchema,
  CreateMataKuliahSchema,
  CreateProdiSchema,
  CreateTahunAkademikSchema,
  EnrollKrsSchema,
  ROLE_GROUPS,
  SiadakImportKrsSchema,
  UpdateAcademicPolicySchema,
  UpdateEnrollmentStatusSchema,
  UpdateKelasKuliahSchema,
  UpdateKrsPreferencesSchema,
  UpdateMataKuliahSchema,
  UpdateProdiSchema,
  UpdateTahunAkademikSchema,
  UpdateTutonConsentSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  activateTahunAkademikController,
  activateTutonController,
  acceptTataTertibController,
  createAnnouncementController,
  createCalendarEventController,
  createKelasKuliahController,
  createMataKuliahController,
  createProdiController,
  createTahunAkademikController,
  deleteCalendarEventController,
  deleteMataKuliahController,
  deleteTahunAkademikController,
  enrollKrsController,
  generateKrsRegistrationBillingController,
  getAcademicPolicyController,
  getAdminOverviewController,
  getDosenOverviewController,
  getKrsWorkspaceMetaController,
  getMyKrsController,
  getStudentOverviewController,
  getStudentScheduleController,
  getTutonConsentListController,
  downloadStudentKtpuPdfController,
  listAnnouncementsController,
  listCalendarEventsController,
  listDosenAdviseesController,
  listEnrollmentsByKelasController,
  listKelasKuliahsController,
  updateAcademicPolicyController,
  updateMataKuliahController,
  updateTahunAkademikController,
  listMataKuliahsController,
  listProdisController,
  listTahunAkademiksController,
  previewAcademicCodeController,
  siadakImportKrsController,
  updateEnrollmentStatusController,
  updateKelasKuliahController,
  updateKrsPreferencesController,
  updateProdiController,
  updateTutonConsentController,
} from './academic.controller.js';

const router = Router();

router.use(requireAuth);

// Program Studi
router.get('/prodi', listProdisController);
router.post(
  '/prodi',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ body: CreateProdiSchema }),
  createProdiController
);
router.patch(
  '/prodi/:id',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: UpdateProdiSchema }),
  updateProdiController
);

// Tahun Akademik
router.get('/tahun-akademik', listTahunAkademiksController);
router.post(
  '/tahun-akademik',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ body: CreateTahunAkademikSchema }),
  createTahunAkademikController
);
router.patch(
  '/tahun-akademik/:id/activate',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema }),
  activateTahunAkademikController
);
router.patch(
  '/tahun-akademik/:id',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: UpdateTahunAkademikSchema }),
  updateTahunAkademikController
);
router.delete(
  '/tahun-akademik/:id',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema }),
  deleteTahunAkademikController
);

// Academic Policy
router.get(
  '/policy',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  getAcademicPolicyController
);
router.patch(
  '/policy',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ body: UpdateAcademicPolicySchema }),
  updateAcademicPolicyController
);

// Mata Kuliah
router.get(
  '/mata-kuliah',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  listMataKuliahsController
);
router.post(
  '/mata-kuliah',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ body: CreateMataKuliahSchema }),
  createMataKuliahController
);
router.patch(
  '/mata-kuliah/:id',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: UpdateMataKuliahSchema }),
  updateMataKuliahController
);
router.delete(
  '/mata-kuliah/:id',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema }),
  deleteMataKuliahController
);

// Kelas Kuliah
router.get(
  '/kelas',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  listKelasKuliahsController
);
router.post(
  '/kelas',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ body: CreateKelasKuliahSchema }),
  createKelasKuliahController
);
router.patch(
  '/kelas/:id',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: UpdateKelasKuliahSchema }),
  updateKelasKuliahController
);

// KRS & Enrollment
router.get(
  '/admin/overview',
  requireRole([...ROLE_GROUPS.ALL_DIRECTORATE_ADMIN]),
  getAdminOverviewController
);
router.get(
  '/pa/advisees',
  requireRole(['dosen']),
  listDosenAdviseesController
);
router.get(
  '/dosen/overview',
  requireRole(['dosen']),
  getDosenOverviewController
);
router.get(
  '/student/overview',
  requireRole(['mahasiswa']),
  getStudentOverviewController
);
router.get(
  '/student/ktpu/pdf',
  requireRole(['mahasiswa']),
  downloadStudentKtpuPdfController
);
router.get(
  '/krs/me',
  requireRole(['mahasiswa']),
  getMyKrsController
);
router.get(
  '/krs/workspace',
  requireRole(['mahasiswa']),
  getKrsWorkspaceMetaController
);
router.patch(
  '/krs/preferences',
  requireRole(['mahasiswa']),
  validateRequest({ body: UpdateKrsPreferencesSchema }),
  updateKrsPreferencesController
);
router.post(
  '/krs/billing',
  requireRole(['mahasiswa']),
  generateKrsRegistrationBillingController
);
router.get(
  '/krs/tuton-consent',
  requireRole(['mahasiswa']),
  getTutonConsentListController
);
router.put(
  '/krs/tuton-consent',
  requireRole(['mahasiswa']),
  validateRequest({ body: UpdateTutonConsentSchema }),
  updateTutonConsentController
);
router.get(
  '/kelas/:id/enrollments',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema }),
  listEnrollmentsByKelasController
);
router.post(
  '/krs/enroll',
  requireRole(['mahasiswa', ...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ body: EnrollKrsSchema }),
  enrollKrsController
);
router.patch(
  '/krs/:id/status',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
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
  '/krs/:id/accept-tata-tertib',
  requireRole(['mahasiswa']),
  validateRequest({ params: UuidParamSchema }),
  acceptTataTertibController
);
router.post(
  '/krs/siadak-import',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ body: SiadakImportKrsSchema }),
  siadakImportKrsController
);

// Pengumuman & Kalender Akademik
router.get('/announcements', listAnnouncementsController);
router.post(
  '/announcements',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy', 'dosen']),
  validateRequest({ body: CreateAnnouncementSchema }),
  createAnnouncementController
);
router.get('/calendar-events', listCalendarEventsController);
router.post(
  '/calendar-events',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ body: CreateAcademicCalendarEventSchema }),
  createCalendarEventController
);
router.delete(
  '/calendar-events/:id',
  requireRole([...ROLE_GROUPS.ACADEMIC_ADMIN]),
  validateRequest({ params: UuidParamSchema }),
  deleteCalendarEventController
);

// Penjadwalan TTM / Tuweb / Praktik Mahasiswa
router.get('/student/schedule', requireRole(['mahasiswa']), getStudentScheduleController);

// Auto-generate code preview (NIM, MK, Kelas, TA, Prodi, Bahan Ajar)
router.get(
  '/code-preview',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'dosen']),
  previewAcademicCodeController
);

export default router;
