import express, { type NextFunction, type Request, type Response, Router } from 'express';
import { ERROR_CODES } from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { optionalAuth, requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { publicUploadRateLimiter } from '../../shared/middlewares/rateLimit.middleware.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { sendSuccess } from '../../shared/utils/response.js';
import {
  assertValidStorageCategory,
  readStoredObjectBuffer,
  saveUploadedBuffer,
  STORAGE_POLICIES,
} from './storage.service.js';
import {
  assertPublicDocsDownloadAccess,
  assertStorageDownloadAccess,
} from './storage.access.service.js';

const router = Router();

function authorizeStorageAction(action: 'upload' | 'download') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawCategory = typeof req.params.category === 'string' ? req.params.category : '';
      const category = assertValidStorageCategory(rawCategory);
      const policy = STORAGE_POLICIES[category];

      const isPublic = action === 'upload' ? policy.publicUpload : policy.publicDownload;
      if (isPublic) {
        if (action === 'download' && category === 'public-docs') {
          await optionalAuth(req, res, next);
          return;
        }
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
    if (!STORAGE_POLICIES[category].publicDownload && req.user) {
      await assertStorageDownloadAccess(category, rawFilename, req.user.id, req.user.role);
    } else if (category === 'public-docs') {
      await assertPublicDocsDownloadAccess(rawFilename, req.user);
    }
    const { filename, buffer, contentType } = await readStoredObjectBuffer(category, rawFilename);

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${filename}"`
    );

    const rangeHeader = req.headers.range;
    if (rangeHeader && /^bytes=\d*-\d*$/i.test(rangeHeader.trim())) {
      const [rawStart, rawEnd] = rangeHeader.replace(/^bytes=/i, '').split('-');
      const total = buffer.length;
      const start = rawStart ? Number(rawStart) : 0;
      const end = rawEnd ? Math.min(Number(rawEnd), total - 1) : total - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const chunk = buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(chunk.length));
      res.send(chunk);
      return;
    }

    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  }
);

function extractMultipartFile(
  body: Buffer,
  contentTypeHeader: string
): { buffer: Buffer; mimeType: string } | null {
  const match = contentTypeHeader.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  const boundary = (match?.[1] ?? match?.[2])?.trim();
  if (!boundary) return null;

  const delim = Buffer.from(`--${boundary}`);
  const crlfCrlf = Buffer.from('\r\n\r\n');
  let pos = body.indexOf(delim);
  if (pos < 0) return null;
  pos += delim.length;

  while (pos < body.length) {
    if (body[pos] === 0x2d && body[pos + 1] === 0x2d) break; // '--' end marker
    if (body[pos] === 0x0d && body[pos + 1] === 0x0a) pos += 2;

    const headerEnd = body.indexOf(crlfCrlf, pos);
    if (headerEnd < 0) break;

    const headersText = body.subarray(pos, headerEnd).toString('utf8');
    const dataStart = headerEnd + 4;
    const nextDelim = body.indexOf(delim, dataStart);
    if (nextDelim < 0) break;

    const dataEnd =
      nextDelim >= 2 && body[nextDelim - 2] === 0x0d && body[nextDelim - 1] === 0x0a
        ? nextDelim - 2
        : nextDelim;

    if (/filename=|name="file"/i.test(headersText)) {
      const ctMatch = headersText.match(/content-type:\s*([^\r\n;]+)/i);
      const mimeType = (ctMatch?.[1] ?? '').trim().toLowerCase();
      return {
        buffer: body.subarray(dataStart, dataEnd),
        mimeType,
      };
    }

    pos = nextDelim + delim.length;
  }

  return null;
}

router.post(
  '/upload/:category',
  publicUploadRateLimiter,
  authorizeStorageAction('upload'),
  express.raw({
    limit: '76mb',
    type: () => true,
  }),
  async (req: Request, res: Response): Promise<Response> => {
    const rawCategory = typeof req.params.category === 'string' ? req.params.category : '';
    const category = assertValidStorageCategory(rawCategory);

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Payload binary tidak valid atau Content-Type tidak didukung'
      );
    }

    const rawContentType = req.headers['content-type'] ?? '';
    let fileBuffer = req.body;
    let mimeType = rawContentType.split(';')[0].trim().toLowerCase();

    if (mimeType === 'multipart/form-data') {
      const extracted = extractMultipartFile(req.body, rawContentType);
      if (!extracted || extracted.buffer.length === 0) {
        throw new AppError(
          400,
          ERROR_CODES.VALIDATION_ERROR,
          'Field file pada FormData tidak ditemukan atau kosong'
        );
      }
      fileBuffer = extracted.buffer;
      mimeType = extracted.mimeType;
    }

    const data = await saveUploadedBuffer({
      buffer: fileBuffer,
      mimeType,
      category,
    });

    if (req.user) {
      await recordActivityLog({
        userId: req.user.id,
        action: 'STORAGE_FILE_UPLOADED',
        entityType: 'storage',
        entityId: `${category}/${data.file_url.split('/').pop() ?? ''}`,
        ipAddress: req.ip,
      });
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: 'File berhasil diunggah',
      data,
    });
  }
);

export default router;
