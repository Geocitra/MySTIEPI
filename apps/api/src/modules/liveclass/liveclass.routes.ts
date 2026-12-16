import { Router } from 'express';
import { z } from 'zod';
import {
  CreateLiveSessionSchema,
  EndLiveSessionSchema,
  ROLE_GROUPS,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { requireKelasAccess } from '../../shared/middlewares/ownership.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  createLiveSessionController,
  endLiveSessionController,
  joinLiveSessionController,
  listLiveSessionsController,
} from './liveclass.controller.js';

const router = Router();
const KelasIdParamSchema = z.object({ kelasId: z.string().uuid() });

router.use(requireAuth);

router.get(
  '/kelas/:kelasId',
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  listLiveSessionsController
);

router.post(
  '/kelas/:kelasId',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: KelasIdParamSchema, body: CreateLiveSessionSchema }),
  requireKelasAccess('kelasId'),
  createLiveSessionController
);

router.post(
  '/:id/join',
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  validateRequest({ params: UuidParamSchema }),
  joinLiveSessionController
);

router.patch(
  '/:id/end',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: EndLiveSessionSchema }),
  endLiveSessionController
);

export default router;
