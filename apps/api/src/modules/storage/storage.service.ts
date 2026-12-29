import crypto from 'node:crypto';
import path from 'node:path';
import { ERROR_CODES, ROLE_GROUPS, USER_ROLES, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { getStorageProvider, type StorageProvider } from './storage.provider.js';

export const ALLOWED_STORAGE_CATEGORIES = [
  'public-docs',
  'bahan-ajar',
  'tugas',
  'dispensasi',
  'presensi',
  'pmb',
  'ticket',
  'mahasiswa-docs',
  'chat',
  'avatar',
  'certificates',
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
    uploadRoles: [...ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN, 'admin_academy'],
    downloadRoles: USER_ROLES,
  },
  'bahan-ajar': {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: [...ROLE_GROUPS.ACADEMIC_ADMIN, 'admin_academy', 'dosen', 'instruktur_asesor'],
    downloadRoles: [...ROLE_GROUPS.ACADEMIC_ADMIN, 'admin_academy', 'dosen', 'mahasiswa'],
  },
  tugas: {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: ['mahasiswa', ...ROLE_GROUPS.ELEARNING_STAFF],
    downloadRoles: ['mahasiswa', ...ROLE_GROUPS.ELEARNING_STAFF],
  },
  dispensasi: {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: ['mahasiswa', ...ROLE_GROUPS.ACADEMIC_ADMIN],
    downloadRoles: ['mahasiswa', ...ROLE_GROUPS.ELEARNING_STAFF],
  },
  presensi: {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: ['mahasiswa', ...ROLE_GROUPS.ELEARNING_STAFF],
    downloadRoles: ['mahasiswa', ...ROLE_GROUPS.ELEARNING_STAFF],
  },
  pmb: {
    publicUpload: true,
    publicDownload: false,
    uploadRoles: USER_ROLES,
    downloadRoles: [...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN],
  },
  ticket: {
    publicUpload: true,
    publicDownload: false,
    uploadRoles: USER_ROLES,
    downloadRoles: [...ROLE_GROUPS.LSP_ADMIN, ...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN],
  },
  'mahasiswa-docs': {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: ['mahasiswa', ...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN],
    downloadRoles: ['mahasiswa', ...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN],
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
  certificates: {
    publicUpload: false,
    publicDownload: false,
    uploadRoles: [...ROLE_GROUPS.LSP_ADMIN, 'instruktur_asesor'],
    downloadRoles: USER_ROLES,
  },
};

const ALLOWED_MIMES: Record<string, { ext: string; magic?: number[]; magicOffset?: number }> = {
  'application/pdf': { ext: 'pdf', magic: [0x25, 0x50, 0x44, 0x46] },
  'image/png': { ext: 'png', magic: [0x89, 0x50, 0x4e, 0x47] },
  'image/jpeg': { ext: 'jpg', magic: [0xff, 0xd8, 0xff] },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: 'docx',
    magic: [0x50, 0x4b, 0x03, 0x04],
  },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    ext: 'xlsx',
    magic: [0x50, 0x4b, 0x03, 0x04],
  },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': {
    ext: 'pptx',
    magic: [0x50, 0x4b, 0x03, 0x04],
  },
  'video/mp4': {
    ext: 'mp4',
    magic: [0x66, 0x74, 0x79, 0x70], // 'ftyp' at byte offset 4
    magicOffset: 4,
  },
  'video/webm': {
    ext: 'webm',
    magic: [0x1a, 0x45, 0xdf, 0xa3],
  },
};

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const DEFAULT_MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const VIDEO_MAX_UPLOAD_BYTES = 75 * 1024 * 1024;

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
  const offset = spec.magicOffset ?? 0;
  if (buffer.length < offset + spec.magic.length) return false;
  return spec.magic.every((byte, idx) => buffer[offset + idx] === byte);
}

export function getContentTypeForFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return EXT_TO_CONTENT_TYPE[ext] ?? 'application/octet-stream';
}

export async function saveUploadedBuffer(params: {
  buffer: Buffer;
  mimeType: string;
  category: StorageCategory;
  baseDir?: string;
  provider?: StorageProvider;
}) {
  const category = assertValidStorageCategory(params.category);
  const mimeType = params.mimeType.toLowerCase();
  const spec = ALLOWED_MIMES[mimeType];

  if (!spec) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      `Tipe file tidak diizinkan (${mimeType || 'unknown'}). Gunakan PDF, PNG, JPG, DOCX, XLSX, PPTX, MP4, atau WebM`
    );
  }

  const isVideo = mimeType === 'video/mp4' || mimeType === 'video/webm';
  if (isVideo && category !== 'bahan-ajar') {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Upload video (MP4/WebM) hanya diizinkan pada kategori bahan-ajar'
    );
  }

  const maxBytes = isVideo ? VIDEO_MAX_UPLOAD_BYTES : DEFAULT_MAX_UPLOAD_BYTES;
  if (params.buffer.length > maxBytes) {
    throw new AppError(
      413,
      ERROR_CODES.VALIDATION_ERROR,
      `Ukuran file melebihi batas maksimal ${Math.round(maxBytes / (1024 * 1024))} MB`
    );
  }

  if (!validateFileMagicBytes(params.buffer, mimeType)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Signature file tidak cocok dengan Content-Type (spoofed MIME ditolak)'
    );
  }

  const sha256 = crypto.createHash('sha256').update(params.buffer).digest('hex');
  const fileName = `${crypto.randomUUID()}.${spec.ext}`;
  const key = `${category}/${fileName}`;
  const provider = params.provider ?? getStorageProvider(params.baseDir);

  await provider.putObject(key, params.buffer, mimeType);

  return {
    file_url: `/api/v1/storage/files/${key}`,
    file_hash: sha256,
    sha256,
    size_bytes: params.buffer.length,
    mime_type: mimeType,
  };
}

export async function readStoredObjectBuffer(
  category: StorageCategory,
  rawFilename: string,
  options?: { baseDir?: string; provider?: StorageProvider }
) {
  const safeFilename = path.basename(rawFilename);
  if (!safeFilename || safeFilename !== rawFilename || safeFilename.includes('..')) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Nama file tidak valid');
  }

  const key = `${category}/${safeFilename}`;
  const provider = options?.provider ?? getStorageProvider(options?.baseDir);
  const found = await provider.getObjectBuffer(key);
  if (!found) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'File tidak ditemukan');
  }

  return {
    filename: safeFilename,
    buffer: found.buffer,
    contentType: found.contentType ?? getContentTypeForFilename(safeFilename),
  };
}

function extractStorageKey(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = '/api/v1/storage/files/';
  const idx = url.indexOf(marker);
  if (idx < 0) return null;
  const raw = url.slice(idx + marker.length).split('?')[0]?.replace(/^\/+/, '');
  return raw || null;
}

export async function collectReferencedStorageKeys(): Promise<Set<string>> {
  const [
    users,
    materials,
    tugas,
    submissions,
    dispensasi,
    chats,
    sesi,
    skemas,
    enrollments,
    certs,
    pmb,
    tickets,
    dataChanges,
    publicDocs,
    cmsPosts,
    mhsDocs,
  ] = await Promise.all([
    prisma.user.findMany({ where: { avatarUrl: { not: null } }, select: { avatarUrl: true } }),
    prisma.bahanAjar.findMany({ select: { fileUrl: true } }),
    prisma.tugas.findMany({ where: { lampiranUrl: { not: null } }, select: { lampiranUrl: true } }),
    prisma.tugasSubmission.findMany({ select: { fileUrl: true } }),
    prisma.izinDispensasi.findMany({ select: { buktiUrl: true } }),
    prisma.chatMessage.findMany({
      where: { attachmentUrl: { not: null } },
      select: { attachmentUrl: true },
    }),
    prisma.liveSession.findMany({
      where: { recordingUrl: { not: null } },
      select: { recordingUrl: true },
    }),
    prisma.skemaSertifikasi.findMany({
      where: { externalPortalUrl: { not: null } },
      select: { externalPortalUrl: true },
    }),
    prisma.sertifikasiEnrollment.findMany({
      where: { portfolioUrl: { not: null } },
      select: { portfolioUrl: true },
    }),
    prisma.certificate.findMany({ where: { pdfUrl: { not: null } }, select: { pdfUrl: true } }),
    prisma.pmbApplicant.findMany({
      select: { ktpUrl: true, ijazahUrl: true, pasFotoUrl: true, transkripRplUrl: true },
    }),
    prisma.publicTicket.findMany({
      where: { lampiranUrl: { not: null } },
      select: { lampiranUrl: true },
    }),
    prisma.dataChangeRequest.findMany({ select: { buktiUrl: true } }),
    prisma.publicDocument.findMany({
      select: { fileUrl: true, tinjauanUrl: true, daftarIsiUrl: true },
    }),
    prisma.cmsPost.findMany({
      where: { thumbnailUrl: { not: null } },
      select: { thumbnailUrl: true },
    }),
    prisma.mahasiswaDocument.findMany({ select: { fileUrl: true } }),
  ]);

  const referenced = new Set<string>();
  const add = (url: string | null | undefined) => {
    const key = extractStorageKey(url);
    if (key) referenced.add(key);
  };

  for (const r of users) add(r.avatarUrl);
  for (const r of materials) add(r.fileUrl);
  for (const r of tugas) add(r.lampiranUrl);
  for (const r of submissions) add(r.fileUrl);
  for (const r of dispensasi) add(r.buktiUrl);
  for (const r of chats) add(r.attachmentUrl);
  for (const r of sesi) add(r.recordingUrl);
  for (const r of skemas) add(r.externalPortalUrl);
  for (const r of enrollments) add(r.portfolioUrl);
  for (const r of certs) add(r.pdfUrl);
  for (const r of pmb) {
    add(r.ktpUrl);
    add(r.ijazahUrl);
    add(r.pasFotoUrl);
    add(r.transkripRplUrl);
  }
  for (const r of tickets) add(r.lampiranUrl);
  for (const r of dataChanges) add(r.buktiUrl);
  for (const r of publicDocs) {
    add(r.fileUrl);
    add(r.tinjauanUrl);
    add(r.daftarIsiUrl);
  }
  for (const r of cmsPosts) add(r.thumbnailUrl);
  for (const r of mhsDocs) add(r.fileUrl);

  return referenced;
}

export async function pruneOrphanStorageFiles(options?: {
  baseDir?: string;
  provider?: StorageProvider;
  gracePeriodMs?: number;
}): Promise<number> {
  const provider = options?.provider ?? getStorageProvider(options?.baseDir);
  const graceMs = options?.gracePeriodMs ?? 24 * 60 * 60 * 1000;
  const cutoffMs = Date.now() - graceMs;

  const [objects, referenced] = await Promise.all([
    provider.listObjects(),
    collectReferencedStorageKeys(),
  ]);

  let deleted = 0;
  for (const obj of objects) {
    if (referenced.has(obj.key)) continue;
    if (obj.lastModifiedMs > cutoffMs) continue;
    await provider.deleteObject(obj.key);
    deleted += 1;
  }

  return deleted;
}
