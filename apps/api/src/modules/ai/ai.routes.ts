import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';
import { AiStudyQuerySchema, ERROR_CODES, ROLE_GROUPS, type AiStudyQueryInput } from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { publicChatRateLimiter } from '../../shared/middlewares/rateLimit.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import { sendSuccess } from '../../shared/utils/response.js';
import { askPublicCampusBot, askStudyAssistant } from './ai.service.js';

const router = Router();
const PublicChatSchema = z.object({
  message: z.string().trim().min(2, 'Pertanyaan minimal 2 karakter').max(500),
});

router.post(
  '/public-chat',
  publicChatRateLimiter,
  validateRequest({ body: PublicChatSchema }),
  async (req: Request, res: Response): Promise<Response> => {
    const body = req.body as { message: string };
    const data = await askPublicCampusBot(body.message);
    return sendSuccess(res, { message: 'Jawaban STIEPI Campus Bot', data });
  }
);

router.post(
  '/study-assistant',
  requireAuth,
  requireRole([...ROLE_GROUPS.ELEARNING_ALL]),
  validateRequest({ body: AiStudyQuerySchema }),
  async (req: Request, res: Response): Promise<Response> => {
    if (!req.user) {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    }
    const data = await askStudyAssistant(
      req.user.id,
      req.user.role,
      req.body as AiStudyQueryInput,
      req.ip
    );
    return sendSuccess(res, { message: 'Jawaban AI Study Assistant', data });
  }
);

export default router;
