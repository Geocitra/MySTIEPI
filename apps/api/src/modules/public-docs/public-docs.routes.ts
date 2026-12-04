import { Router, type Request, type Response } from 'express';
import {
  CreateCmsPostSchema,
  CreatePublicDocumentSchema,
  ERROR_CODES,
  type CmsPostType,
  type CreateCmsPostInput,
  type CreatePublicDocumentInput,
  type PublicDocCategory,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { sendSuccess } from '../../shared/utils/response.js';

const router = Router();

// Public Download Center & CMS Berita/Agenda
router.get('/documents', async (req: Request, res: Response) => {
  const kategori =
    typeof req.query.kategori === 'string' ? (req.query.kategori as PublicDocCategory) : undefined;
  const data = await prisma.publicDocument.findMany({
    where: { isPublished: true, ...(kategori ? { kategori } : {}) },
    orderBy: { createdAt: 'desc' },
  });
  return sendSuccess(res, { message: 'Daftar dokumen publik', data });
});

router.get('/posts', async (req: Request, res: Response) => {
  const tipe = typeof req.query.tipe === 'string' ? (req.query.tipe as CmsPostType) : undefined;
  const data = await prisma.cmsPost.findMany({
    where: { isPublished: true, ...(tipe ? { tipe } : {}) },
    orderBy: { publishedAt: 'desc' },
    take: 50,
  });
  return sendSuccess(res, { message: 'Daftar berita dan agenda kampus', data });
});

// Admin endpoints
router.post(
  '/documents',
  requireAuth,
  requireRole(['admin_akademik', 'admin_academy']),
  validateRequest({ body: CreatePublicDocumentSchema }),
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    const input = req.body as CreatePublicDocumentInput;
    const doc = await prisma.publicDocument.create({
      data: {
        kategori: input.kategori,
        judul: input.judul,
        deskripsi: input.deskripsi ?? null,
        fileUrl: input.file_url,
        isPublished: input.is_published,
        createdById: req.user.id,
      },
    });
    await recordActivityLog({
      userId: req.user.id,
      action: 'PUBLIC_DOC_CREATED',
      entityType: 'public_documents',
      entityId: doc.id,
      ipAddress: req.ip,
    });
    return sendSuccess(res, { statusCode: 201, message: 'Dokumen publik ditambahkan', data: doc });
  }
);

router.post(
  '/posts',
  requireAuth,
  requireRole(['admin_akademik', 'admin_academy']),
  validateRequest({ body: CreateCmsPostSchema }),
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
    const input = req.body as CreateCmsPostInput;
    const post = await prisma.cmsPost.create({
      data: {
        tipe: input.tipe,
        slug: input.slug,
        judul: input.judul,
        ringkasan: input.ringkasan ?? null,
        konten: input.konten,
        thumbnailUrl: input.thumbnail_url ?? null,
        eventDate: input.event_date ?? null,
        isPublished: input.is_published,
        createdById: req.user.id,
      },
    });
    await recordActivityLog({
      userId: req.user.id,
      action: 'CMS_POST_CREATED',
      entityType: 'cms_posts',
      entityId: post.id,
      ipAddress: req.ip,
    });
    return sendSuccess(res, { statusCode: 201, message: 'Berita/agenda dipublikasikan', data: post });
  }
);

export default router;
