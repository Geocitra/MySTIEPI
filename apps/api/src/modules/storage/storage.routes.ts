import express, { type NextFunction, type Request, type Response, Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ERROR_CODES } from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { sendSuccess } from '../../shared/utils/response.js';
import {
  assertValidStorageCategory,
  saveUploadedBuffer,
  STORAGE_POLICIES,
} from './storage.service.js';

const router = Router();

function authorizeStorageAction(action: 'upload' | 'download') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawCategory = typeof req.params.category === 'string' ? req.params.category : '';
      const category = assertValidStorageCategory(rawCategory);
      const policy = STORAGE_POLICIES[category];

      const isPublic = action === 'upload' ? policy.publicUpload : policy.publicDownload;
      if (isPublic) {
        next();
        return;
      }

      await requireAuth(req, res, (authErr?: unknown) => {
        if (authErr) {
          next(authErr);
          return;
        }
        const allowedRoles = action === 'upload' ? policy.uploadRoles : policy.downloadRoles;
        if (!req.user || !allowedRoles.includes(req.user.role)) {
          next(
            new AppError(
              403,
              ERROR_CODES.FORBIDDEN,
              `Anda tidak memiliki hak ${action} pada kategori '${category}'`
            )
          );
          return;
        }
        next();
      });
    } catch (err) {
      next(err);
    }
  };
}

router.get(
  '/files/:category/:filename',
  authorizeStorageAction('download'),
  async (req: Request, res: Response): Promise<void> => {
    const rawCategory = typeof req.params.category === 'string' ? req.params.category : '';
    const rawFilename = typeof req.params.filename === 'string' ? req.params.filename : '';
    const category = assertValidStorageCategory(rawCategory);

    // Anti path-traversal
    const safeFilename = path.basename(rawFilename);
    if (!safeFilename || safeFilename !== rawFilename || safeFilename.includes('..')) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Nama file tidak valid');
    }

    const filePath = path.resolve(process.cwd(), 'storage', category, safeFilename);
    try {
      await fs.access(filePath);
    } catch {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'File tidak ditemukan');
    }

    if (req.query.download === '1') {
      res.download(filePath, safeFilename);
      return;
    }

    res.sendFile(filePath);
  }
);

router.post(
  '/upload/:category',
  authorizeStorageAction('upload'),
  express.raw({
    limit: '15mb',
    type: [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ],
  }),
  async (req: Request, res: Response): Promise<Response> => {
    const rawCategory = typeof req.params.category === 'string' ? req.params.category : '';
    const category = assertValidStorageCategory(rawCategory);

    if (!Buffer.isBuffer(req.body)) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Payload binary tidak valid atau Content-Type tidak didukung'
      );
    }

    const mimeType = (req.headers['content-type'] ?? '').split(';')[0].trim();
    const data = await saveUploadedBuffer({
      buffer: req.body,
      mimeType,
      category,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'File berhasil diunggah',
      data,
    });
  }
);

export default router;
