import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  CreateDataChangeRequestSchema,
  ERROR_CODES,
  ReviewDataChangeRequestSchema,
  ROLE_GROUPS,
  UuidParamSchema,
  type CreateDataChangeRequestInput,
  type DataChangeStatus,
  type ReviewDataChangeRequestInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as studentReqService from './student-requests.service.js';

const router = Router();

router.use(requireAuth);

const ListRequestsQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

router.get(
  '/',
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]),
  validateRequest({ query: ListRequestsQuerySchema }),
  async (req: Request, res: Response) => {
    const status =
      typeof req.query.status === 'string' ? (req.query.status as DataChangeStatus) : undefined;
    const data = await studentReqService.listAllDataChangeRequests(status);
    return sendSuccess(res, { message: 'Daftar pengajuan perubahan data mahasiswa', data });
  }
);

router.get('/me', requireRole(['mahasiswa']), async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await studentReqService.listMyDataChangeRequests(req.user.id);
  return sendSuccess(res, { message: 'Riwayat pengajuan perubahan data', data });
});

router.post(
  '/',
  requireRole(['mahasiswa']),
  validateRequest({ body: CreateDataChangeRequestSchema }),
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    const data = await studentReqService.createDataChangeRequest(
      req.user.id,
      req.body as CreateDataChangeRequestInput,
      req.ip
    );
    return sendSuccess(res, { statusCode: 201, message: 'Pengajuan perubahan data dikirim', data });
  }
);

router.patch(
  '/:id/review',
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: ReviewDataChangeRequestSchema }),
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    const data = await studentReqService.reviewDataChangeRequest(
      req.params.id as string,
      req.body as ReviewDataChangeRequestInput,
      req.user.id,
      req.ip
    );
    return sendSuccess(res, { message: 'Review perubahan data disimpan', data });
  }
);

export default router;
