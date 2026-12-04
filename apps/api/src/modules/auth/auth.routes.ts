import { Router } from 'express';
import { z } from 'zod';
import {
  LoginSchema,
  RefreshTokenSchema,
  RegisterPublicSchema,
  UpdatePublicProfileSchema,
} from '@mystiepi/shared';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  getMeController,
  loginController,
  logoutController,
  refreshController,
  registerPublicController,
  updateMeController,
  updateMyAvatarController,
} from './auth.controller.js';

const UpdateAvatarBodySchema = z.object({
  avatar_url: z.string().trim().min(1).max(500),
});

const router = Router();

router.post('/login', validateRequest({ body: LoginSchema }), loginController);
router.post('/register-public', validateRequest({ body: RegisterPublicSchema }), registerPublicController);
router.post('/refresh', validateRequest({ body: RefreshTokenSchema }), refreshController);
router.post('/logout', logoutController);
router.get('/me', requireAuth, getMeController);
router.patch(
  '/me',
  requireAuth,
  validateRequest({ body: UpdatePublicProfileSchema }),
  updateMeController
);
router.patch(
  '/me/avatar',
  requireAuth,
  validateRequest({ body: UpdateAvatarBodySchema }),
  updateMyAvatarController
);

export default router;
