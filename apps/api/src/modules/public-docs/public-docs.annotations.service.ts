import { ERROR_CODES, type CreateLibraryAnnotationInput } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';

export async function listLibraryAnnotations(userId: string, bookKey: string) {
  return prisma.libraryAnnotation.findMany({
    where: { userId, bookKey },
    orderBy: [{ pageNumber: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function createLibraryAnnotation(
  userId: string,
  bookKey: string,
  input: CreateLibraryAnnotationInput
) {
  if (input.kind === 'BOOKMARK') {
    const existing = await prisma.libraryAnnotation.findFirst({
      where: {
        userId,
        bookKey,
        pageNumber: input.page_number,
        kind: 'BOOKMARK',
      },
    });
    if (existing) {
      return existing;
    }
  }

  return prisma.libraryAnnotation.create({
    data: {
      userId,
      bookKey,
      pageNumber: input.page_number,
      kind: input.kind,
      noteText: input.note_text ?? '',
    },
  });
}

export async function deleteLibraryAnnotation(userId: string, annotationId: string) {
  const existing = await prisma.libraryAnnotation.findUnique({
    where: { id: annotationId },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Catatan atau bookmark tidak ditemukan');
  }
  if (existing.userId !== userId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak menghapus catatan ini');
  }
  await prisma.libraryAnnotation.delete({ where: { id: annotationId } });
  return { deleted: true, id: annotationId };
}
