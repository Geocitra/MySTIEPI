import { Router } from 'express';
import {
  AssignDosenPaSchema,
  CreateDosenSchema,
  CreateInstrukturAsesorSchema,
  CreateMahasiswaSchema,
  ListActivityLogsQuerySchema,
  ListUsersQuerySchema,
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
  requireRole(['admin_akademik', 'admin_academy']),
  validateRequest({ query: ListUsersQuerySchema }),
  listUsersController
);
router.post(
  '/mahasiswa',
  requireRole(['admin_akademik']),
  validateRequest({ body: CreateMahasiswaSchema }),
  createMahasiswaController
);
router.post(
  '/dosen',
  requireRole(['admin_akademik']),
  validateRequest({ body: CreateDosenSchema }),
  createDosenController
);
router.post(
  '/instruktur-asesor',
  requireRole(['admin_akademik', 'admin_academy']),
  validateRequest({ body: CreateInstrukturAsesorSchema }),
  createInstrukturAsesorController
);
router.patch(
  '/:id/status',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: UpdateUserStatusSchema }),
  updateUserStatusController
);
router.patch(
  '/mahasiswa/:id/dosen-pa',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: AssignDosenPaSchema }),
  assignDosenPaController
);
router.patch(
  '/mahasiswa/:id/academic',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: UpdateMahasiswaAcademicSchema }),
  updateMahasiswaAcademicController
);
router.get(
  '/activity-logs',
  requireRole(['admin_akademik', 'admin_academy']),
  validateRequest({ query: ListActivityLogsQuerySchema }),
  listActivityLogsController
);

export default router;
