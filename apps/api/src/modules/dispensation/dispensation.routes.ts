import { Router } from 'express';
import { z } from 'zod';
import {
  CreateDispensasiSchema,
  ReviewDispensasiSchema,
  ROLE_GROUPS,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { requireKelasAccess } from '../../shared/middlewares/ownership.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  createDispensasiController,
  listDispensationsByKelasController,
  listMyDispensationsController,
  reviewDispensasiController,
} from './dispensation.controller.js';

const router = Router();
const KelasIdParamSchema = z.object({ kelasId: z.string().uuid() });

router.use(requireAuth);

router.get('/me', requireRole(['mahasiswa']), listMyDispensationsController);

router.get(
  '/kelas/:kelasId',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  listDispensationsByKelasController
);

router.post(
  '/',
  requireRole(['mahasiswa']),
  validateRequest({ body: CreateDispensasiSchema }),
  createDispensasiController
);

router.patch(
  '/:id/review',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: ReviewDispensasiSchema }),
  reviewDispensasiController
);

export default router;
