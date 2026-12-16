import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type CmsPostType,
  type CreateCmsPostInput,
  type CreatePublicDocumentInput,
  type PublicDocCategory,
  type UpdateCmsPostInput,
  type UpdatePublicDocumentInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as publicDocsService from './public-docs.service.js';
import * as annotationsService from './public-docs.annotations.service.js';

export async function listPublicDocumentsController(req: Request, res: Response): Promise<Response> {
  const kategori =
    typeof req.query.kategori === 'string' ? (req.query.kategori as PublicDocCategory) : undefined;
  const includeDraft =
    hasAnyRole(req.user?.role, ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN) &&
    req.query.include_draft === 'true';
  const data = await publicDocsService.listPublicDocuments(kategori, includeDraft);
  return sendSuccess(res, { message: 'Daftar dokumen publik', data });
}

export async function listCmsPostsController(req: Request, res: Response): Promise<Response> {
  const tipe = typeof req.query.tipe === 'string' ? (req.query.tipe as CmsPostType) : undefined;
  const includeDraft =
    hasAnyRole(req.user?.role, ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN) &&
    req.query.include_draft === 'true';
  const data = await publicDocsService.listCmsPosts(tipe, includeDraft);
  return sendSuccess(res, { message: 'Daftar berita dan agenda kampus', data });
}

export async function listPublicLibraryMaterialsController(
  req: Request,
  res: Response
): Promise<Response> {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const scope = typeof req.query.scope === 'string' ? req.query.scope : undefined;
  const actor = req.user ? { id: req.user.id, role: req.user.role } : undefined;
  const data = await publicDocsService.listPublicLibraryMaterials(q, actor, scope);
  return sendSuccess(res, { message: 'Katalog pustaka digital Ruang Baca Virtual', data });
}

export async function openLibraryMaterialController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await publicDocsService.openLibraryMaterialForReading(req.params.id as string, {
    id: req.user.id,
    role: req.user.role,
  });
  return sendSuccess(res, { message: 'Akses e-book materi kuliah dicatat', data });
}

export async function streamLibraryMaterialFileController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const { filename, buffer, contentType } = await publicDocsService.readLibraryMaterialPdfStream(
    req.params.id as string,
    { id: req.user.id, role: req.user.role }
  );
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  res.send(buffer);
}

export async function createPublicDocumentController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const doc = await publicDocsService.createPublicDocument(
    req.body as CreatePublicDocumentInput,
    req.user.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Dokumen publik ditambahkan', data: doc });
}

export async function createCmsPostController(req: Request, res: Response): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const post = await publicDocsService.createCmsPost(
    req.body as CreateCmsPostInput,
    req.user.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Berita/agenda dipublikasikan', data: post });
}

export async function updatePublicDocumentController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const doc = await publicDocsService.updatePublicDocument(
    req.params.id as string,
    req.body as UpdatePublicDocumentInput,
    req.user.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Dokumen publik diperbarui', data: doc });
}

export async function deletePublicDocumentController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await publicDocsService.deletePublicDocument(
    req.params.id as string,
    req.user.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Dokumen publik dihapus', data });
}

export async function updateCmsPostController(req: Request, res: Response): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const post = await publicDocsService.updateCmsPost(
    req.params.id as string,
    req.body as UpdateCmsPostInput,
    req.user.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Post CMS diperbarui', data: post });
}

export async function deleteCmsPostController(req: Request, res: Response): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await publicDocsService.deleteCmsPost(
    req.params.id as string,
    req.user.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Post CMS dihapus', data });
}

export async function listLibraryAnnotationsController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await annotationsService.listLibraryAnnotations(
    req.user.id,
    req.params.bookKey as string
  );
  return sendSuccess(res, { message: 'Daftar bookmark & catatan pustaka', data });
}

export async function createLibraryAnnotationController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await annotationsService.createLibraryAnnotation(
    req.user.id,
    req.params.bookKey as string,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Bookmark/catatan pustaka tersimpan',
    data,
  });
}

export async function deleteLibraryAnnotationController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  const data = await annotationsService.deleteLibraryAnnotation(
    req.user.id,
    req.params.id as string
  );
  return sendSuccess(res, { message: 'Bookmark/catatan pustaka dihapus', data });
}
