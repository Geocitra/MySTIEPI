import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type CreateMataKuliahInput,
  type CreateProdiInput,
  type CreateTahunAkademikInput,
  type UpdateMataKuliahInput,
  type UpdateProdiInput,
  type UpdateTahunAkademikInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export {
  createKelasKuliah,
  getDefaultAcademicPolicy,
  listKelasKuliahs,
  updateDefaultAcademicPolicy,
  updateKelasKuliah,
} from './academic.kelas.service.js';

export async function listProdis() {
  return prisma.programStudi.findMany({
    orderBy: { kodeProdi: 'asc' },
  });
}

export async function createProdi(input: CreateProdiInput, actorUserId: string, ip?: string) {
  const prodi = await prisma.programStudi.create({
    data: {
      kodeProdi: input.kode_prodi,
      namaProdi: input.nama_prodi,
      jenjang: input.jenjang,
      ...(input.fakultas !== undefined ? { fakultas: input.fakultas } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PRODI_CREATED',
    entityType: 'program_studis',
    entityId: prodi.id,
    ipAddress: ip,
  });

  return prodi;
}

export async function updateProdi(
  id: string,
  input: UpdateProdiInput,
  actorUserId: string,
  ip?: string
) {
  const prodi = await prisma.programStudi.update({
    where: { id },
    data: {
      ...(input.kode_prodi !== undefined ? { kodeProdi: input.kode_prodi } : {}),
      ...(input.nama_prodi !== undefined ? { namaProdi: input.nama_prodi } : {}),
      ...(input.jenjang !== undefined ? { jenjang: input.jenjang } : {}),
      ...(input.fakultas !== undefined ? { fakultas: input.fakultas } : {}),
      ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PRODI_UPDATED',
    entityType: 'program_studis',
    entityId: prodi.id,
    ipAddress: ip,
  });

  return prodi;
}

export async function listTahunAkademiks() {
  return prisma.tahunAkademik.findMany({
    orderBy: { kode: 'desc' },
  });
}

export async function createTahunAkademik(
  input: CreateTahunAkademikInput,
  actorUserId: string,
  ip?: string
) {
  const ta = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    if (input.is_active) {
      await tx.tahunAkademik.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }
    return tx.tahunAkademik.create({
      data: {
        kode: input.kode,
        nama: input.nama,
        isActive: input.is_active,
        krsStartAt: input.krs_start_at,
        krsEndAt: input.krs_end_at,
      },
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TAHUN_AKADEMIK_CREATED',
    entityType: 'tahun_akademiks',
    entityId: ta.id,
    ipAddress: ip,
  });

  return ta;
}

export async function activateTahunAkademik(id: string, actorUserId: string, ip?: string) {
  const ta = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.tahunAkademik.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tahun akademik tidak ditemukan');
    }
    await tx.tahunAkademik.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });
    return tx.tahunAkademik.update({
      where: { id },
      data: { isActive: true },
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TAHUN_AKADEMIK_ACTIVATED',
    entityType: 'tahun_akademiks',
    entityId: ta.id,
    ipAddress: ip,
  });

  return ta;
}

export async function updateTahunAkademik(
  id: string,
  input: UpdateTahunAkademikInput,
  actorUserId: string,
  ip?: string
) {
  const ta = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.tahunAkademik.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tahun akademik tidak ditemukan');
    }
    const nextStart = input.krs_start_at ?? existing.krsStartAt;
    const nextEnd = input.krs_end_at ?? existing.krsEndAt;
    if (nextEnd <= nextStart) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Tanggal selesai KRS harus setelah tanggal mulai KRS');
    }
    if (input.is_active) {
      await tx.tahunAkademik.updateMany({
        where: { isActive: true, id: { not: id } },
        data: { isActive: false },
      });
    }
    return tx.tahunAkademik.update({
      where: { id },
      data: {
        ...(input.kode !== undefined ? { kode: input.kode } : {}),
        ...(input.nama !== undefined ? { nama: input.nama } : {}),
        ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
        ...(input.krs_start_at !== undefined ? { krsStartAt: input.krs_start_at } : {}),
        ...(input.krs_end_at !== undefined ? { krsEndAt: input.krs_end_at } : {}),
      },
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TAHUN_AKADEMIK_UPDATED',
    entityType: 'tahun_akademiks',
    entityId: ta.id,
    ipAddress: ip,
  });

  return ta;
}

export async function deleteTahunAkademik(id: string, actorUserId: string, ip?: string) {
  const existing = await prisma.tahunAkademik.findUnique({
    where: { id },
    select: {
      id: true,
      _count: { select: { kelasKuliahs: true, transactions: true, pmbPeriods: true } },
    },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tahun akademik tidak ditemukan');
  }
  if (
    existing._count.kelasKuliahs > 0 ||
    existing._count.transactions > 0 ||
    existing._count.pmbPeriods > 0
  ) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Tahun akademik tidak dapat dihapus karena sudah memiliki kelas, periode PMB, atau transaksi'
    );
  }
  await prisma.tahunAkademik.delete({ where: { id } });
  await recordActivityLog({
    userId: actorUserId,
    action: 'TAHUN_AKADEMIK_DELETED',
    entityType: 'tahun_akademiks',
    entityId: id,
    ipAddress: ip,
  });
  return { id, deleted: true };
}

export async function listMataKuliahs(prodiId?: string) {
  return prisma.mataKuliah.findMany({
    where: prodiId ? { prodiId } : undefined,
    include: {
      prodi: { select: { id: true, kodeProdi: true, namaProdi: true } },
    },
    orderBy: [{ semesterPaket: 'asc' }, { kodeMk: 'asc' }],
  });
}

export async function createMataKuliah(
  input: CreateMataKuliahInput,
  actorUserId: string,
  ip?: string
) {
  const prodi = await prisma.programStudi.findUnique({
    where: { id: input.prodi_id },
    select: { id: true, isActive: true },
  });
  if (!prodi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan');
  }
  if (!prodi.isActive) {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'Program studi berstatus non-aktif');
  }

  const mk = await prisma.mataKuliah.create({
    data: {
      prodiId: input.prodi_id,
      kodeMk: input.kode_mk,
      namaMk: input.nama_mk,
      sks: input.sks,
      semesterPaket: input.semester_paket,
      kategoriMk: input.kategori_mk ?? 'INTI',
      kodeWaktuUjian: input.kode_waktu_ujian ?? null,
      kodeSetaraLama: input.kode_setara_lama ?? null,
      deskripsi: input.deskripsi ?? null,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'MATA_KULIAH_CREATED',
    entityType: 'mata_kuliahs',
    entityId: mk.id,
    ipAddress: ip,
  });

  return mk;
}

export async function updateMataKuliah(
  id: string,
  input: UpdateMataKuliahInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.mataKuliah.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Mata kuliah tidak ditemukan');
  }
  if (input.prodi_id) {
    const prodi = await prisma.programStudi.findUnique({ where: { id: input.prodi_id }, select: { id: true } });
    if (!prodi) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan');
  }
  const mk = await prisma.mataKuliah.update({
    where: { id },
    data: {
      ...(input.prodi_id !== undefined ? { prodiId: input.prodi_id } : {}),
      ...(input.kode_mk !== undefined ? { kodeMk: input.kode_mk } : {}),
      ...(input.nama_mk !== undefined ? { namaMk: input.nama_mk } : {}),
      ...(input.sks !== undefined ? { sks: input.sks } : {}),
      ...(input.semester_paket !== undefined ? { semesterPaket: input.semester_paket } : {}),
      ...(input.kategori_mk !== undefined ? { kategoriMk: input.kategori_mk } : {}),
      ...(input.kode_waktu_ujian !== undefined ? { kodeWaktuUjian: input.kode_waktu_ujian } : {}),
      ...(input.kode_setara_lama !== undefined ? { kodeSetaraLama: input.kode_setara_lama } : {}),
      ...(input.deskripsi !== undefined ? { deskripsi: input.deskripsi } : {}),
      ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
    },
  });
  await recordActivityLog({
    userId: actorUserId,
    action: 'MATA_KULIAH_UPDATED',
    entityType: 'mata_kuliahs',
    entityId: mk.id,
    ipAddress: ip,
  });
  return mk;
}

export async function deleteMataKuliah(id: string, actorUserId: string, ip?: string) {
  const [existing, docLinksCount] = await Promise.all([
    prisma.mataKuliah.findUnique({
      where: { id },
      select: {
        id: true,
        _count: { select: { kelasKuliahs: true, bahanAjars: true, bankSoals: true } },
      },
    }),
    prisma.mataKuliahDocument.count({ where: { mataKuliahId: id } }),
  ]);
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Mata kuliah tidak ditemukan');
  }
  const hasRefs =
    existing._count.kelasKuliahs > 0 ||
    existing._count.bahanAjars > 0 ||
    existing._count.bankSoals > 0 ||
    docLinksCount > 0;
  if (hasRefs) {
    const archived = await prisma.mataKuliah.update({
      where: { id },
      data: { isActive: false },
    });
    await recordActivityLog({
      userId: actorUserId,
      action: 'MATA_KULIAH_ARCHIVED',
      entityType: 'mata_kuliahs',
      entityId: id,
      ipAddress: ip,
    });
    return { id, deleted: false, archived: true, mata_kuliah: archived };
  }
  await prisma.mataKuliah.delete({ where: { id } });
  await recordActivityLog({
    userId: actorUserId,
    action: 'MATA_KULIAH_DELETED',
    entityType: 'mata_kuliahs',
    entityId: id,
    ipAddress: ip,
  });
  return { id, deleted: true, archived: false };
}

