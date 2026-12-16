import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  CreateTicketSchema,
  ERROR_CODES,
  RespondTicketSchema,
  ROLE_GROUPS,
  UuidParamSchema,
  type CreateTicketInput,
  type RespondTicketInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import {
  optionalAuth,
  requireAuth,
  requireRole,
} from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  publicFormRateLimiter,
  publicTrackingRateLimiter,
} from '../../shared/middlewares/rateLimit.middleware.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as ticketingService from './ticketing.service.js';

const router = Router();
const TicketNumberParamSchema = z.object({ ticketNumber: z.string().trim().min(4).max(40) });

// Public endpoints (PPID & Tracking)
router.post(
  '/',
  publicFormRateLimiter,
  optionalAuth,
  validateRequest({ body: CreateTicketSchema }),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await ticketingService.createTicket(
      req.body as CreateTicketInput,
      req.user?.id ?? null,
      req.ip
    );
    return sendSuccess(res, { statusCode: 201, message: 'Tiket berhasil dibuat', data });
  }
);

router.get(
  '/track/:ticketNumber',
  publicTrackingRateLimiter,
  validateRequest({ params: TicketNumberParamSchema }),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await ticketingService.trackTicketPublic(req.params.ticketNumber as string);
    return sendSuccess(res, { message: 'Status tiket', data });
  }
);

// Authenticated user self-view
router.get('/me', requireAuth, async (req: Request, res: Response): Promise<Response> => {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await ticketingService.listMyTickets(req.user.id);
  return sendSuccess(res, { message: 'Daftar tiket Anda', data });
});

// Admin endpoints (Kemahasiswaan & Academy LSP + Super Admin)
router.use(requireAuth, requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN, 'admin_academy']));

router.get('/', async (_req: Request, res: Response): Promise<Response> => {
  const data = await ticketingService.listTicketsForAdmin();
  return sendSuccess(res, { message: 'Daftar tiket PPID & Helpdesk', data });
});

router.patch(
  '/:id/respond',
  validateRequest({ params: UuidParamSchema, body: RespondTicketSchema }),
  async (req: Request, res: Response): Promise<Response> => {
    if (!req.user) {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    }
    const data = await ticketingService.respondToTicket(
      req.params.id as string,
      req.body as RespondTicketInput,
      req.user.id,
      req.ip
    );
    return sendSuccess(res, { message: 'Tanggapan tiket disimpan', data });
  }
);

export default router;
