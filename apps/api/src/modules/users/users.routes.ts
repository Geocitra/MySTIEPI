import { Router } from 'express';
import {
  AssignDosenPaSchema,
  CreateDosenSchema,
  CreateInstrukturAsesorSchema,
  CreateMahasiswaSchema,
  ListActivityLogsQuerySchema,
  ListUsersQuerySchema,
  ROLE_GROUPS,
  UpdateMahasiswaAcademicSchema,
  UpdateUserStatusSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  assignDosenPaController,
  createDosenController,
  createInstrukturAsesorController,
  createMahasiswaController,
  listActivityLogsController,
  listUsersController,
  updateMahasiswaAcademicController,
  updateUserStatusController,
} from './users.controller.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requireRole([...ROLE_GROUPS.ALL_DIRECTORATE_ADMIN, 'admin_academy']),
  validateRequest({ query: ListUsersQuerySchema }),
  listUsersController
);
router.post(
  '/mahasiswa',
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]),
  validateRequest({ body: CreateMahasiswaSchema }),
  createMahasiswaController
);
router.post(
  '/dosen',
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]),
  validateRequest({ body: CreateDosenSchema }),
  createDosenController
);
router.post(
  '/instruktur-asesor',
  requireRole([...ROLE_GROUPS.LSP_ADMIN]),
  validateRequest({ body: CreateInstrukturAsesorSchema }),
  createInstrukturAsesorController
);
router.patch(
  '/:id/status',
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: UpdateUserStatusSchema }),
  updateUserStatusController
);
router.patch(
  '/mahasiswa/:id/dosen-pa',
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: AssignDosenPaSchema }),
  assignDosenPaController
);
router.patch(
  '/mahasiswa/:id/academic',
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: UpdateMahasiswaAcademicSchema }),
  updateMahasiswaAcademicController
);
router.get(
  '/activity-logs',
  requireRole([...ROLE_GROUPS.STAFF_ANY_ADMIN]),
  validateRequest({ query: ListActivityLogsQuerySchema }),
  listActivityLogsController
);

export default router;
