import { Router } from 'express';
import { z } from 'zod';
import {
  CreateDiscussionSchema,
  ROLE_GROUPS,
  SendChatMessageSchema,
  SendPrivateChatSchema,
  UpdateDiscussionSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { requireKelasAccess } from '../../shared/middlewares/ownership.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  createDiscussionController,
  listChatMessagesController,
  listDiscussionsByKelasController,
  listPrivateMessagesController,
  postChatMessageController,
  sendPrivateMessageController,
  updateDiscussionController,
} from './communication.controller.js';

const router = Router();
const KelasIdParamSchema = z.object({ kelasId: z.string().uuid() });

router.use(requireAuth);

router.get(
  '/kelas/:kelasId/discussions',
  validateRequest({ params: KelasIdParamSchema }),
  requireKelasAccess('kelasId'),
  listDiscussionsByKelasController
);
router.post(
  '/kelas/:kelasId/discussions',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: KelasIdParamSchema, body: CreateDiscussionSchema }),
  requireKelasAccess('kelasId'),
  createDiscussionController
);

router.patch(
  '/discussions/:id',
  requireRole([...ROLE_GROUPS.ELEARNING_STAFF]),
  validateRequest({ params: UuidParamSchema, body: UpdateDiscussionSchema }),
  updateDiscussionController
);
router.get(
  '/discussions/:id/messages',
  validateRequest({ params: UuidParamSchema }),
  listChatMessagesController
);
router.post(
  '/discussions/:id/messages',
  validateRequest({ params: UuidParamSchema, body: SendChatMessageSchema }),
  postChatMessageController
);

router.get(
  '/private/:id',
  validateRequest({ params: UuidParamSchema }),
  listPrivateMessagesController
);
router.post(
  '/private',
  validateRequest({ body: SendPrivateChatSchema }),
  sendPrivateMessageController
);

export default router;
