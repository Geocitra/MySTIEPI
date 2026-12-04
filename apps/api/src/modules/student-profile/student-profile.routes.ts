import { Router, type Request, type Response } from 'express';
import {
  ERROR_CODES,
  UpdateMahasiswaSelfServiceSchema,
  UpsertMahasiswaDocumentSchema,
  type UpdateMahasiswaSelfServiceInput,
  type UpsertMahasiswaDocumentInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as studentProfileService from './student-profile.service.js';

const router = Router();

router.use(requireAuth, requireRole(['mahasiswa']));

router.get('/detail', async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await studentProfileService.getMyStudentProfileDetail(req.user.id);
  return sendSuccess(res, { message: 'Detail profil mahasiswa', data });
});

router.patch(
  '/contact-and-survey',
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

export default router;
