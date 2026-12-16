import { Router } from 'express';
import { z } from 'zod';
import {
  CreateCmsPostSchema,
  CreateLibraryAnnotationSchema,
  CreatePublicDocumentSchema,
  ROLE_GROUPS,
  UpdateCmsPostSchema,
  UpdatePublicDocumentSchema,
  UuidParamSchema,
} from '@mystiepi/shared';
import {
  optionalAuth,
  requireAuth,
  requireRole,
} from '../../shared/middlewares/auth.middleware.js';
import { validateRequest } from '../../shared/middlewares/validate.middleware.js';
import {
  createCmsPostController,
  createLibraryAnnotationController,
  createPublicDocumentController,
  deleteCmsPostController,
  deleteLibraryAnnotationController,
  deletePublicDocumentController,
  listCmsPostsController,
  listLibraryAnnotationsController,
  listPublicDocumentsController,
  listPublicLibraryMaterialsController,
  openLibraryMaterialController,
  streamLibraryMaterialFileController,
  updateCmsPostController,
  updatePublicDocumentController,
} from './public-docs.controller.js';

const router = Router();
const LibraryIdParamSchema = z.object({
  id: z
    .string()
    .regex(
      /^(pubdoc-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      'ID pustaka tidak valid'
    ),
});
const BookKeyParamSchema = z.object({
  bookKey: z.string().trim().min(1).max(120),
});

// Public Download Center, Digital Library RBV Master & CMS Berita/Agenda
router.get('/documents', listPublicDocumentsController);
router.get('/posts', listCmsPostsController);
router.get('/library', optionalAuth, listPublicLibraryMaterialsController);
router.post(
  '/library/:id/open',
  requireAuth,
  validateRequest({ params: LibraryIdParamSchema }),
  openLibraryMaterialController
);
router.get(
  '/library/:id/file',
  requireAuth,
  validateRequest({ params: LibraryIdParamSchema }),
  streamLibraryMaterialFileController
);
router.get(
  '/library/:bookKey/annotations',
  requireAuth,
  validateRequest({ params: BookKeyParamSchema }),
  listLibraryAnnotationsController
);
router.post(
  '/library/:bookKey/annotations',
  requireAuth,
  validateRequest({ params: BookKeyParamSchema, body: CreateLibraryAnnotationSchema }),
  createLibraryAnnotationController
);
router.delete(
  '/library/annotations/:id',
  requireAuth,
  validateRequest({ params: UuidParamSchema }),
  deleteLibraryAnnotationController
);

// Admin endpoints
router.post(
  '/documents',
  requireAuth,
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy']),
  validateRequest({ body: CreatePublicDocumentSchema }),
  createPublicDocumentController
);
router.patch(
  '/documents/:id',
  requireAuth,
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy']),
  validateRequest({ params: UuidParamSchema, body: UpdatePublicDocumentSchema }),
  updatePublicDocumentController
);
router.delete(
  '/documents/:id',
  requireAuth,
  requireRole([...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy']),
  validateRequest({ params: UuidParamSchema }),
  deletePublicDocumentController
);

router.post(
  '/posts',
  requireAuth,
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN, 'admin_academy']),
  validateRequest({ body: CreateCmsPostSchema }),
  createCmsPostController
);
router.patch(
  '/posts/:id',
  requireAuth,
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN, 'admin_academy']),
  validateRequest({ params: UuidParamSchema, body: UpdateCmsPostSchema }),
  updateCmsPostController
);
router.delete(
  '/posts/:id',
  requireAuth,
  requireRole([...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN, 'admin_academy']),
  validateRequest({ params: UuidParamSchema }),
  deleteCmsPostController
);

export default router;
