import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  ERROR_CODES,
  MAHASISWA_DOC_STATUSES,
  ReviewMahasiswaDocumentSchema,
  ROLE_GROUPS,
  UpdateMahasiswaSelfServiceSchema,
  UpsertMahasiswaDocumentSchema,
  UuidParamSchema,
  type MahasiswaDocStatus,
  type ReviewMahasiswaDocumentInput,
  type UpdateMahasiswaSelfServiceInput,
  type UpsertMahasiswaDocumentInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as studentProfileService from './student-profile.service.js';

const router = Router();
const ManageDocsQuerySchema = z.object({
  status: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.enum(MAHASISWA_DOC_STATUSES).optional()
  ),
});

router.use(requireAuth);

router.get('/detail', requireRole(['mahasiswa']), async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await studentProfileService.getMyStudentProfileDetail(req.user.id);
  return sendSuccess(res, { message: 'Detail profil mahasiswa', data });
});

router.patch(
  '/contact-and-survey',
  requireRole(['mahasiswa']),
  validateRequest({ body: UpdateMahasiswaSelfServiceSchema }),
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    const data = await studentProfileService.updateMyContactAndSurvey(
      req.user.id,
      req.body as UpdateMahasiswaSelfServiceInput,
      req.ip
    );
    return sendSuccess(res, { message: 'Informasi kontak & pendataan berhasil diperbarui', data });
  }
);

router.put(
  '/documents',
  requireRole(['mahasiswa']),
  validateRequest({ body: UpsertMahasiswaDocumentSchema }),
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    const data = await studentProfileService.upsertMyStudentDocument(
      req.user.id,
      req.body as UpsertMahasiswaDocumentInput,
      req.ip
    );
    return sendSuccess(res, { message: 'Berkas mahasiswa berhasil disimpan', data });
  }
);

router.get(
  '/documents/manage',
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]),
  validateRequest({ query: ManageDocsQuerySchema }),
  async (req: Request, res: Response) => {
    const status = req.query.status as MahasiswaDocStatus | undefined;
    const data = await studentProfileService.listMahasiswaDocumentsForAdmin(status);
    return sendSuccess(res, { message: 'Daftar berkas mahasiswa untuk verifikasi admin', data });
  }
);

router.patch(
  '/documents/:id/review',
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]),
  validateRequest({ params: UuidParamSchema, body: ReviewMahasiswaDocumentSchema }),
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    const data = await studentProfileService.reviewMahasiswaDocument(
      req.params.id as string,
      req.body as ReviewMahasiswaDocumentInput,
      req.user.id,
      req.ip
    );
    return sendSuccess(res, { message: 'Status verifikasi berkas mahasiswa diperbarui', data });
  }
);

export default router;
