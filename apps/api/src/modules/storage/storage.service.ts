import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ERROR_CODES, USER_ROLES, type UserRole } from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';

export const ALLOWED_STORAGE_CATEGORIES = [
  'public-docs',
  'bahan-ajar',
  'tugas',
  'dispensasi',
  'pmb',
  'chat',
  'avatar',
] as const;

export type StorageCategory = (typeof ALLOWED_STORAGE_CATEGORIES)[number];

export interface StorageCategoryPolicy {
  publicUpload: boolean;
  publicDownload: boolean;
  uploadRoles: readonly UserRole[];
  downloadRoles: readonly UserRole[];
}

export const STORAGE_POLICIES: Record<StorageCategory, StorageCategoryPolicy> = {
  'public-docs': {
    publicUpload: false,
    publicDownload: true,
    uploadRoles: ['admin_akademik', 'admin_academy'],
    downloadRoles: USER_ROLES,
  },
  'bahan-ajar': {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: ['admin_akademik', 'admin_academy', 'dosen', 'instruktur_asesor'],
    downloadRoles: USER_ROLES,
  },
  tugas: {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: ['mahasiswa', 'dosen', 'admin_akademik'],
    downloadRoles: ['mahasiswa', 'dosen', 'admin_akademik'],
  },
  dispensasi: {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: ['mahasiswa', 'admin_akademik'],
    downloadRoles: ['mahasiswa', 'dosen', 'admin_akademik'],
  },
  pmb: {
    publicUpload: true,
    publicDownload: false,
    uploadRoles: USER_ROLES,
    downloadRoles: ['admin_akademik'],
  },
  chat: {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: USER_ROLES,
    downloadRoles: USER_ROLES,
  },
  avatar: {
    publicUpload: false,
    publicDownload: true,
    uploadRoles: USER_ROLES,
    downloadRoles: USER_ROLES,
  },
};

const ALLOWED_MIMES: Record<string, { ext: string; magic?: number[] }> = {
  'application/pdf': { ext: 'pdf', magic: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  'image/png': { ext: 'png', magic: [0x89, 0x50, 0x4e, 0x47] },
  'image/jpeg': { ext: 'jpg', magic: [0xff, 0xd8, 0xff] },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: 'docx',
    magic: [0x50, 0x4b, 0x03, 0x04], // PK..
  },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    ext: 'xlsx',
    magic: [0x50, 0x4b, 0x03, 0x04], // PK..
  },
};

export function assertValidStorageCategory(raw: string): StorageCategory {
  if (!ALLOWED_STORAGE_CATEGORIES.includes(raw as StorageCategory)) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Kategori penyimpanan tidak valid');
  }
  return raw as StorageCategory;
}

export function validateFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
  const spec = ALLOWED_MIMES[mimeType];
  if (!spec) return false;
  if (!spec.magic) return true;
  if (buffer.length < spec.magic.length) return false;
  return spec.magic.every((byte, idx) => buffer[idx] === byte);
}

export async function saveUploadedBuffer(params: {
  buffer: Buffer;
  mimeType: string;
  category: StorageCategory;
  baseDir?: string;
}) {
  const { buffer, mimeType, category } = params;
  if (!buffer || buffer.length === 0) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'File kosong tidak dapat diunggah');
  }

  const spec = ALLOWED_MIMES[mimeType];
  if (!spec) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, `Tipe file '${mimeType}' tidak diizinkan`);
  }

  if (!validateFileMagicBytes(buffer, mimeType)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Isi file tidak sesuai dengan tipe MIME yang dikirim (magic bytes mismatch)'
    );
  }

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const fileName = `${crypto.randomUUID()}.${spec.ext}`;
  const storageRoot = params.baseDir ?? path.resolve(process.cwd(), 'storage');
  const targetDir = path.join(storageRoot, category);

  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(path.join(targetDir, fileName), buffer);

  return {
    file_url: `/api/v1/storage/files/${category}/${fileName}`,
    file_hash: sha256,
    size_bytes: buffer.length,
    mime_type: mimeType,
  };
}
