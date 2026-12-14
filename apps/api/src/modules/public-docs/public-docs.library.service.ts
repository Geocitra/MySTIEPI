import { ERROR_CODES, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import {
  assertValidStorageCategory,
  readStoredObjectBuffer,
} from '../storage/storage.service.js';

const STUDENT_LIBRARY_ROLES: readonly UserRole[] = [
  'mahasiswa',
  'dosen',
  'admin_akademik',
  'admin_academy',
];

export function canAccessStudentLibrary(role?: UserRole): boolean {
  return Boolean(role && STUDENT_LIBRARY_ROLES.includes(role));
}

async function resolveStudentLibraryContext(actor?: { id: string; role: UserRole }) {
  let studentProdiId: string | null = null;
  let enrolledMkIds = new Set<string>();
  if (actor?.role === 'mahasiswa') {
    const profile = await prisma.mahasiswaProfile.findUnique({
      where: { userId: actor.id },
      select: { id: true, prodiId: true },
    });
    if (profile) {
      studentProdiId = profile.prodiId;
      const enrollments = await prisma.enrollment.findMany({
        where: { mahasiswaId: profile.id, status: 'approved', ikutTuton: true },
        select: { kelas: { select: { mataKuliahId: true } } },
      });
      enrolledMkIds = new Set(enrollments.map((e) => e.kelas.mataKuliahId));
    }
  }
  return { studentProdiId, enrolledMkIds };
}

function canStudentReadCourses(
  courses: Array<{ id: string; prodiId?: string | null; prodi?: { id?: string } | null }>,
  studentProdiId: string | null,
  enrolledMkIds: Set<string>
): boolean {
  if (courses.some((c) => enrolledMkIds.has(c.id))) return true;
  if (courses.length === 0) return true;
  return Boolean(
    studentProdiId && courses.some((c) => (c.prodi?.id ?? c.prodiId) === studentProdiId)
  );
}

export async function listPublicLibraryMaterials(
  q?: string,
  actor?: { id: string; role: UserRole },
  scope?: string
) {
  const query = q?.trim();
  const roleAllowed = canAccessStudentLibrary(actor?.role);
  const { studentProdiId, enrolledMkIds } = await resolveStudentLibraryContext(actor);

  const [materials, bmpDocs] = await Promise.all([
    prisma.bahanAjar.findMany({
      where: {
        isLibraryMaster: true,
        ...(query
          ? {
              OR: [
                { judul: { contains: query, mode: 'insensitive' } },
                { mataKuliah: { namaMk: { contains: query, mode: 'insensitive' } } },
                { mataKuliah: { kodeMk: { contains: query, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        mataKuliah: {
          select: {
            id: true,
            kodeMk: true,
            namaMk: true,
            sks: true,
            semesterPaket: true,
            prodi: { select: { id: true, kodeProdi: true, namaProdi: true, jenjang: true } },
          },
        },
        uploadedBy: { select: { namaLengkap: true } },
        _count: { select: { materialAccesses: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.publicDocument.findMany({
      where: {
        isPublished: true,
        OR: [{ kodeBahanAjar: { not: null } }, { mataKuliahs: { some: {} } }],
        ...(query
          ? {
              AND: [
                {
                  OR: [
                    { judul: { contains: query, mode: 'insensitive' } },
                    { kodeBahanAjar: { contains: query, mode: 'insensitive' } },
                    {
                      mataKuliahs: {
                        some: {
                          mataKuliah: {
                            OR: [
                              { kodeMk: { contains: query, mode: 'insensitive' } },
                              { namaMk: { contains: query, mode: 'insensitive' } },
                            ],
                          },
                        },
                      },
                    },
                  ],
                },
              ],
            }
          : {}),
      },
      include: {
        mataKuliahs: {
          include: {
            mataKuliah: {
              select: {
                id: true,
                kodeMk: true,
                namaMk: true,
                sks: true,
                semesterPaket: true,
                prodi: { select: { id: true, kodeProdi: true, namaProdi: true, jenjang: true } },
              },
            },
          },
        },
        createdBy: { select: { namaLengkap: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);

  const bmpDocIds = bmpDocs.map((d) => d.id);
  const bmpViewCounts = new Map<string, number>();
  if (bmpDocIds.length > 0) {
    const counts = await prisma.activityLog.groupBy({
      by: ['entityId'],
      where: {
        action: 'LIBRARY_BMP_ACCESSED',
        entityType: 'public_documents',
        entityId: { in: bmpDocIds },
      },
      _count: { _all: true },
    });
    for (const row of counts) {
      if (row.entityId) bmpViewCounts.set(row.entityId, row._count._all);
    }
  }

  const mappedBahan = materials.map((m) => {
    const courses = m.mataKuliah ? [m.mataKuliah] : [];
    const inMyKrs = enrolledMkIds.has(m.mataKuliahId);
    const inMyProdi =
      actor?.role === 'mahasiswa'
        ? Boolean(studentProdiId && m.mataKuliah?.prodi?.id === studentProdiId)
        : roleAllowed;
    const itemCanRead =
      roleAllowed &&
      (actor?.role !== 'mahasiswa' || canStudentReadCourses(courses, studentProdiId, enrolledMkIds));
    return {
      id: m.id,
      sourceKind: 'BAHAN_AJAR' as const,
      judul: m.judul,
      tipe: m.tipe,
      isLibraryMaster: m.isLibraryMaster,
      accessLevel: 'MAHASISWA' as const,
      canRead: itemCanRead,
      inMyKrs,
      inMyProdi,
      viewCount: m._count.materialAccesses,
      authorName: m.uploadedBy?.namaLengkap ?? 'Tim Dosen STIEPI',
      fileUrl: itemCanRead ? m.fileUrl : null,
      kodeBahanAjar: null as string | null,
      edisi: null as string | null,
      jumlahModul: null as number | null,
      isbn: null as string | null,
      tinjauanUrl: null as string | null,
      daftarIsiUrl: null as string | null,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      mataKuliah: m.mataKuliah,
      linkedCourses: courses,
    };
  });

  const mappedBmpDocs = bmpDocs.map((doc) => {
    const linkedCourses = doc.mataKuliahs.map((link) => link.mataKuliah);
    const inMyKrs = linkedCourses.some((mk) => enrolledMkIds.has(mk.id));
    const inMyProdi =
      actor?.role === 'mahasiswa'
        ? Boolean(
            studentProdiId &&
              (linkedCourses.length === 0 ||
                linkedCourses.some((mk) => mk.prodi?.id === studentProdiId))
          )
        : roleAllowed;
    const itemCanRead =
      roleAllowed &&
      (actor?.role !== 'mahasiswa' ||
        canStudentReadCourses(linkedCourses, studentProdiId, enrolledMkIds));
    return {
      id: `pubdoc-${doc.id}`,
      sourceKind: 'BMP_DOCUMENT' as const,
      judul: doc.judul,
      tipe: 'pdf',
      isLibraryMaster: true,
      accessLevel: 'MAHASISWA' as const,
      canRead: itemCanRead,
      inMyKrs,
      inMyProdi,
      viewCount: bmpViewCounts.get(doc.id) ?? 0,
      authorName: doc.createdBy?.namaLengkap ?? 'Tim Penyusun BMP',
      fileUrl: itemCanRead ? doc.fileUrl : null,
      kodeBahanAjar: doc.kodeBahanAjar,
      edisi: doc.edisi,
      jumlahModul: doc.jumlahModul,
      isbn: doc.isbn,
      tinjauanUrl: doc.tinjauanUrl,
      daftarIsiUrl: doc.daftarIsiUrl,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      mataKuliah: linkedCourses[0] ?? null,
      linkedCourses,
    };
  });

  const combined = [...mappedBahan, ...mappedBmpDocs];
  if (scope === 'my_books') {
    return combined.filter((item) => item.inMyKrs);
  }
  if (scope === 'account') {
    return combined.filter((item) => item.inMyKrs || item.inMyProdi);
  }
  return combined;
}

async function resolveLibraryMaterialForReader(
  rawId: string,
  actor: { id: string; role: UserRole }
): Promise<{
  kind: 'BAHAN_AJAR' | 'BMP_DOCUMENT';
  rawId: string;
  dbId: string;
  judul: string;
  fileUrl: string;
}> {
  if (!canAccessStudentLibrary(actor.role)) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Koleksi materi kuliah ini khusus untuk mahasiswa terdaftar dan sivitas STIEPI'
    );
  }

  const { studentProdiId, enrolledMkIds } = await resolveStudentLibraryContext(actor);

  if (rawId.startsWith('pubdoc-')) {
    const docId = rawId.slice('pubdoc-'.length);
    const doc = await prisma.publicDocument.findFirst({
      where: {
        id: docId,
        isPublished: true,
        OR: [{ kodeBahanAjar: { not: null } }, { mataKuliahs: { some: {} } }],
      },
      include: {
        mataKuliahs: {
          include: { mataKuliah: { select: { id: true, prodiId: true } } },
        },
      },
    });
    if (!doc) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'E-book BMP Ruang Baca Virtual tidak ditemukan');
    }
    const courses = doc.mataKuliahs.map((l) => l.mataKuliah);
    if (actor.role === 'mahasiswa' && !canStudentReadCourses(courses, studentProdiId, enrolledMkIds)) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Bahan ajar BMP ini khusus untuk mahasiswa Program Studi terkait'
      );
    }
    return { kind: 'BMP_DOCUMENT', rawId, dbId: doc.id, judul: doc.judul, fileUrl: doc.fileUrl };
  }

  const material = await prisma.bahanAjar.findFirst({
    where: { id: rawId, isLibraryMaster: true },
    select: {
      id: true,
      judul: true,
      fileUrl: true,
      mataKuliah: { select: { id: true, prodiId: true } },
    },
  });

  if (!material) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'E-book materi kuliah tidak ditemukan');
  }
  if (
    actor.role === 'mahasiswa' &&
    !canStudentReadCourses([material.mataKuliah], studentProdiId, enrolledMkIds)
  ) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'E-book materi kuliah ini khusus untuk mahasiswa Program Studi terkait'
    );
  }

  return {
    kind: 'BAHAN_AJAR',
    rawId,
    dbId: material.id,
    judul: material.judul,
    fileUrl: material.fileUrl,
  };
}

export async function openLibraryMaterialForReading(
  rawId: string,
  actor: { id: string; role: UserRole }
) {
  const material = await resolveLibraryMaterialForReader(rawId, actor);

  if (material.kind === 'BMP_DOCUMENT') {
    await recordActivityLog({
      userId: actor.id,
      action: 'LIBRARY_BMP_ACCESSED',
      entityType: 'public_documents',
      entityId: material.dbId,
      metadata: { rawId: material.rawId },
    });
    const accessCount = await prisma.activityLog.count({
      where: {
        action: 'LIBRARY_BMP_ACCESSED',
        entityType: 'public_documents',
        entityId: material.dbId,
      },
    });
    return {
      id: material.rawId,
      judul: material.judul,
      fileUrl: `/api/v1/public-docs/library/${material.rawId}/file`,
      accessCount,
    };
  }

  const access = await prisma.materialAccess.upsert({
    where: {
      bahanAjarId_userId: {
        bahanAjarId: material.dbId,
        userId: actor.id,
      },
    },
    update: { accessCount: { increment: 1 } },
    create: {
      bahanAjarId: material.dbId,
      userId: actor.id,
      accessCount: 1,
    },
  });

  return {
    id: material.rawId,
    judul: material.judul,
    fileUrl: `/api/v1/public-docs/library/${material.rawId}/file`,
    accessCount: access.accessCount,
  };
}

export async function readLibraryMaterialPdfStream(
  rawId: string,
  actor: { id: string; role: UserRole }
): Promise<{ filename: string; buffer: Buffer; contentType: string }> {
  const material = await resolveLibraryMaterialForReader(rawId, actor);
  const marker = '/api/v1/storage/files/';
  const idx = material.fileUrl.indexOf(marker);

  if (idx < 0) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Berkas materi tidak tersimpan di penyimpanan internal portal'
    );
  }

  const relPath = material.fileUrl.slice(idx + marker.length).split('?')[0] ?? '';
  const parts = relPath.split('/').filter(Boolean);
  if (parts.length !== 2) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Lokasi berkas materi tidak valid');
  }

  const category = assertValidStorageCategory(parts[0]!);
  return readStoredObjectBuffer(category, parts[1]!);
}
