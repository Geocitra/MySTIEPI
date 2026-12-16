import {
  ERROR_CODES,
  type CmsPostType,
  type CreateCmsPostInput,
  type CreatePublicDocumentInput,
  type PublicDocCategory,
  type UpdateCmsPostInput,
  type UpdatePublicDocumentInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export {
  canAccessStudentLibrary,
  listPublicLibraryMaterials,
  openLibraryMaterialForReading,
  readLibraryMaterialPdfStream,
} from './public-docs.library.service.js';

export async function listPublicDocuments(kategori?: PublicDocCategory, includeDraft = false) {
  return prisma.publicDocument.findMany({
    where: {
      ...(includeDraft ? {} : { isPublished: true }),
      ...(kategori ? { kategori } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listCmsPosts(tipe?: CmsPostType, includeDraft = false) {
  return prisma.cmsPost.findMany({
    where: {
      ...(includeDraft ? {} : { isPublished: true }),
      ...(tipe ? { tipe } : {}),
    },
    orderBy: { publishedAt: 'desc' },
    take: 50,
  });
}

export async function createPublicDocument(
  input: CreatePublicDocumentInput,
  actorUserId: string,
  ip?: string
) {
  const mkIds = input.mata_kuliah_ids ?? [];
  if (mkIds.length > 0) {
    const foundMks = await prisma.mataKuliah.count({ where: { id: { in: mkIds } } });
    if (foundMks !== new Set(mkIds).size) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Salah satu mata kuliah relasi BMP tidak ditemukan');
    }
  }

  const doc = await prisma.$transaction(async (tx) => {
    const created = await tx.publicDocument.create({
      data: {
        kategori: input.kategori,
        judul: input.judul,
        deskripsi: input.deskripsi ?? null,
        fileUrl: input.file_url,
        kodeBahanAjar: input.kode_bahan_ajar ?? null,
        edisi: input.edisi ?? null,
        jumlahModul: input.jumlah_modul ?? null,
        isbn: input.isbn ?? null,
        tinjauanUrl: input.tinjauan_url ?? null,
        daftarIsiUrl: input.daftar_isi_url ?? null,
        isPublished: input.is_published,
        createdById: actorUserId,
      },
    });
    if (mkIds.length > 0) {
      await tx.mataKuliahDocument.createMany({
        data: Array.from(new Set(mkIds)).map((mataKuliahId, idx) => ({
          mataKuliahId,
          publicDocumentId: created.id,
          isPrimary: idx === 0,
        })),
        skipDuplicates: true,
      });
    }
    return created;
  });
  await recordActivityLog({
    userId: actorUserId,
    action: 'PUBLIC_DOC_CREATED',
    entityType: 'public_documents',
    entityId: doc.id,
    ipAddress: ip,
  });
  return doc;
}

export async function createCmsPost(
  input: CreateCmsPostInput,
  actorUserId: string,
  ip?: string
) {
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
      createdById: actorUserId,
    },
  });
  await recordActivityLog({
    userId: actorUserId,
    action: 'CMS_POST_CREATED',
    entityType: 'cms_posts',
    entityId: post.id,
    ipAddress: ip,
  });
  return post;
}

export async function updatePublicDocument(
  id: string,
  input: UpdatePublicDocumentInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.publicDocument.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Dokumen publik tidak ditemukan');
  }
  const mkIds = input.mata_kuliah_ids;
  if (mkIds && mkIds.length > 0) {
    const foundMks = await prisma.mataKuliah.count({ where: { id: { in: mkIds } } });
    if (foundMks !== new Set(mkIds).size) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Salah satu mata kuliah relasi BMP tidak ditemukan');
    }
  }
  const updated = await prisma.$transaction(async (tx) => {
    const doc = await tx.publicDocument.update({
      where: { id },
      data: {
        ...(input.kategori !== undefined ? { kategori: input.kategori } : {}),
        ...(input.judul !== undefined ? { judul: input.judul } : {}),
        ...(input.deskripsi !== undefined ? { deskripsi: input.deskripsi ?? null } : {}),
        ...(input.file_url !== undefined ? { fileUrl: input.file_url } : {}),
        ...(input.kode_bahan_ajar !== undefined ? { kodeBahanAjar: input.kode_bahan_ajar ?? null } : {}),
        ...(input.edisi !== undefined ? { edisi: input.edisi ?? null } : {}),
        ...(input.jumlah_modul !== undefined ? { jumlahModul: input.jumlah_modul ?? null } : {}),
        ...(input.isbn !== undefined ? { isbn: input.isbn ?? null } : {}),
        ...(input.tinjauan_url !== undefined ? { tinjauanUrl: input.tinjauan_url ?? null } : {}),
        ...(input.daftar_isi_url !== undefined ? { daftarIsiUrl: input.daftar_isi_url ?? null } : {}),
        ...(input.is_published !== undefined ? { isPublished: input.is_published } : {}),
      },
    });
    if (mkIds !== undefined) {
      await tx.mataKuliahDocument.deleteMany({ where: { publicDocumentId: id } });
      if (mkIds.length > 0) {
        await tx.mataKuliahDocument.createMany({
          data: Array.from(new Set(mkIds)).map((mataKuliahId, idx) => ({
            mataKuliahId,
            publicDocumentId: id,
            isPrimary: idx === 0,
          })),
          skipDuplicates: true,
        });
      }
    }
    return doc;
  });
  await recordActivityLog({
    userId: actorUserId,
    action: 'PUBLIC_DOC_UPDATED',
    entityType: 'public_documents',
    entityId: id,
    ipAddress: ip,
  });
  return updated;
}

export async function deletePublicDocument(id: string, actorUserId: string, ip?: string) {
  const existing = await prisma.publicDocument.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Dokumen publik tidak ditemukan');
  }
  await prisma.publicDocument.delete({ where: { id } });
  await recordActivityLog({
    userId: actorUserId,
    action: 'PUBLIC_DOC_DELETED',
    entityType: 'public_documents',
    entityId: id,
    ipAddress: ip,
  });
  return { id, deleted: true };
}

export async function updateCmsPost(
  id: string,
  input: UpdateCmsPostInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.cmsPost.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Post CMS tidak ditemukan');
  }
  const updated = await prisma.cmsPost.update({
    where: { id },
    data: {
      ...(input.tipe !== undefined ? { tipe: input.tipe } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.judul !== undefined ? { judul: input.judul } : {}),
      ...(input.ringkasan !== undefined ? { ringkasan: input.ringkasan ?? null } : {}),
      ...(input.konten !== undefined ? { konten: input.konten } : {}),
      ...(input.thumbnail_url !== undefined ? { thumbnailUrl: input.thumbnail_url ?? null } : {}),
      ...(input.event_date !== undefined ? { eventDate: input.event_date ?? null } : {}),
      ...(input.is_published !== undefined ? { isPublished: input.is_published } : {}),
    },
  });
  await recordActivityLog({
    userId: actorUserId,
    action: 'CMS_POST_UPDATED',
    entityType: 'cms_posts',
    entityId: id,
    ipAddress: ip,
  });
  return updated;
}

export async function deleteCmsPost(id: string, actorUserId: string, ip?: string) {
  const existing = await prisma.cmsPost.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Post CMS tidak ditemukan');
  }
  await prisma.cmsPost.delete({ where: { id } });
  await recordActivityLog({
    userId: actorUserId,
    action: 'CMS_POST_DELETED',
    entityType: 'cms_posts',
    entityId: id,
    ipAddress: ip,
  });
  return { id, deleted: true };
}
