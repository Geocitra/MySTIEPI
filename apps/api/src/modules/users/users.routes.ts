import { Router } from 'express';
import {
  AssignDosenPaSchema,
  CreateDosenSchema,
  CreateInstrukturAsesorSchema,
  CreateMahasiswaSchema,
  ListUsersQuerySchema,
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
  listUsersController,
  updateUserStatusController,
} from './users.controller.js';

const router = Router();

router.use(requireAuth, requireRole(['admin_akademik', 'admin_academy']));

router.get('/', validateRequest({ query: ListUsersQuerySchema }), listUsersController);
router.post('/mahasiswa', validateRequest({ body: CreateMahasiswaSchema }), createMahasiswaController);
router.post('/dosen', validateRequest({ body: CreateDosenSchema }), createDosenController);
router.post(
  '/instruktur-asesor',
  validateRequest({ body: CreateInstrukturAsesorSchema }),
  createInstrukturAsesorController
);
router.patch(
  '/:id/status',
  validateRequest({ params: UuidParamSchema, body: UpdateUserStatusSchema }),
  updateUserStatusController
);
router.patch(
  '/mahasiswa/:id/dosen-pa',
  requireRole(['admin_akademik']),
  validateRequest({ params: UuidParamSchema, body: AssignDosenPaSchema }),
  assignDosenPaController
);

export default router;
