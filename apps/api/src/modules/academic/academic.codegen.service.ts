import type { Prisma, PrismaClient } from '@prisma/client';
import {
  buildTaCodeAndName,
  CORE_PRODI_NUM_MAP,
  ERROR_CODES,
  explainNimBreakdown,
  formatNimPrefix,
  suggestProdiAbbr,
  type AcademicCodePreviewType,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { prisma } from '../../config/prisma.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

async function resolveProdiNumCode(db: DbClient, prodiId: string): Promise<{
  prodiNumCode: string;
  kodeProdi: string;
  jenjang: 'D3' | 'S1' | 'S2';
}> {
  const prodis = await db.programStudi.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, kodeProdi: true, jenjang: true },
  });
  const target = prodis.find((p) => p.id === prodiId);
  if (!target) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan');
  }
  const mapped = CORE_PRODI_NUM_MAP[target.kodeProdi.toUpperCase()];
  if (mapped) {
    return {
      prodiNumCode: mapped,
      kodeProdi: target.kodeProdi,
      jenjang: target.jenjang as 'D3' | 'S1' | 'S2',
    };
  }
  const usedNums = new Set(Object.values(CORE_PRODI_NUM_MAP));
  let seq = 4;
  for (const p of prodis) {
    const core = CORE_PRODI_NUM_MAP[p.kodeProdi.toUpperCase()];
    if (core) continue;
    while (usedNums.has(String(seq).padStart(2, '0'))) seq += 1;
    const assigned = String(seq).padStart(2, '0');
    usedNums.add(assigned);
    if (p.id === target.id) {
      return {
        prodiNumCode: assigned,
        kodeProdi: target.kodeProdi,
        jenjang: target.jenjang as 'D3' | 'S1' | 'S2',
      };
    }
    seq += 1;
  }
  return {
    prodiNumCode: '99',
    kodeProdi: target.kodeProdi,
    jenjang: target.jenjang as 'D3' | 'S1' | 'S2',
  };
}

export async function generateNextNim(
  db: DbClient,
  prodiId: string,
  angkatan: number
): Promise<{ nim: string; breakdown: string }> {
  const { prodiNumCode, kodeProdi, jenjang } = await resolveProdiNumCode(db, prodiId);
  const prefix = formatNimPrefix(angkatan, jenjang, prodiNumCode);
  const existing = await db.mahasiswaProfile.findMany({
    where: { nim: { startsWith: prefix } },
    select: { nim: true },
  });
  let maxSeq = 0;
  for (const row of existing) {
    const tail = row.nim.slice(prefix.length);
    if (/^\d{3}$/.test(tail)) {
      maxSeq = Math.max(maxSeq, Number(tail));
    }
  }
  let candidateSeq = maxSeq + 1;
  let candidate = `${prefix}${String(candidateSeq).padStart(3, '0')}`;
  while (existing.some((r) => r.nim === candidate)) {
    candidateSeq += 1;
    candidate = `${prefix}${String(candidateSeq).padStart(3, '0')}`;
  }
  return {
    nim: candidate,
    breakdown: explainNimBreakdown(candidate, kodeProdi),
  };
}

export interface PreviewAcademicCodeInput {
  type: AcademicCodePreviewType;
  prodi_id?: string;
  angkatan?: number;
  semester_paket?: number;
  mata_kuliah_id?: string;
  tahun_akademik_id?: string;
  nama_prodi?: string;
  tahun?: number;
  semester_ke?: '1' | '2' | '3';
}

export async function previewAcademicCode(input: PreviewAcademicCodeInput) {
  if (input.type === 'ta') {
    const year = input.tahun ?? new Date().getFullYear();
    const sem = input.semester_ke ?? '1';
    const res = buildTaCodeAndName(year, sem);
    return { code: res.kode, suggested_name: res.nama, breakdown: res.breakdown };
  }

  if (input.type === 'prodi') {
    const base = suggestProdiAbbr(input.nama_prodi ?? '');
    let candidate = base;
    let suffix = 2;
    while (await prisma.programStudi.findUnique({ where: { kodeProdi: candidate }, select: { id: true } })) {
      candidate = `${base.slice(0, 3)}${suffix}`;
      suffix += 1;
    }
    return {
      code: candidate,
      breakdown: `Singkatan otomatis dari "${input.nama_prodi ?? 'Prodi'}"`,
    };
  }

  if (input.type === 'nim') {
    if (!input.prodi_id) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'prodi_id wajib diisi untuk preview NIM');
    }
    const angkatan = input.angkatan ?? new Date().getFullYear();
    const { nim, breakdown } = await generateNextNim(prisma, input.prodi_id, angkatan);
    return { code: nim, breakdown };
  }

  if (input.type === 'mk') {
    if (!input.prodi_id) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'prodi_id wajib diisi untuk preview MK');
    }
    const prodi = await prisma.programStudi.findUnique({
      where: { id: input.prodi_id },
      select: { kodeProdi: true },
    });
    if (!prodi) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan');
    const sem = Math.min(8, Math.max(1, input.semester_paket ?? 1));
    const prefix = `${prodi.kodeProdi.toUpperCase()}${sem}`;
    const existing = await prisma.mataKuliah.findMany({
      where: { kodeMk: { startsWith: prefix } },
      select: { kodeMk: true },
    });
    let maxSeq = 0;
    for (const row of existing) {
      const tail = row.kodeMk.slice(prefix.length);
      if (/^\d+$/.test(tail)) maxSeq = Math.max(maxSeq, Number(tail));
    }
    const nextSeq = String(maxSeq + 1).padStart(2, '0');
    const code = `${prefix}${nextSeq}`;
    return {
      code,
      breakdown: `${prodi.kodeProdi} (Prodi) • ${sem} (Semester ${sem}) • ${nextSeq} (Urut #${maxSeq + 1})`,
    };
  }

  if (input.type === 'kelas') {
    if (!input.mata_kuliah_id || !input.tahun_akademik_id) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'mata_kuliah_id & tahun_akademik_id wajib diisi');
    }
    const existing = await prisma.kelasKuliah.findMany({
      where: { mataKuliahId: input.mata_kuliah_id, tahunAkademikId: input.tahun_akademik_id },
      select: { namaKelas: true },
    });
    const used = new Set(existing.map((e) => e.namaKelas.trim().toUpperCase()));
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let nextClass = 'A';
    for (const ch of alphabet) {
      if (!used.has(ch)) {
        nextClass = ch;
        break;
      }
    }
    return {
      code: nextClass,
      breakdown: `Kelas berikutnya yang belum terpakai (${existing.length} kelas sudah ada)`,
    };
  }

  if (input.type === 'bahan_ajar') {
    if (!input.mata_kuliah_id) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'mata_kuliah_id wajib diisi');
    }
    const mk = await prisma.mataKuliah.findUnique({
      where: { id: input.mata_kuliah_id },
      select: { kodeMk: true },
    });
    if (!mk) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Mata kuliah tidak ditemukan');
    const prefix = `BMP-${mk.kodeMk}-`;
    const count = await prisma.bahanAjar.count({ where: { mataKuliahId: input.mata_kuliah_id } });
    const nextSeq = String(count + 1).padStart(2, '0');
    return {
      code: `${prefix}${nextSeq}`,
      breakdown: `BMP • ${mk.kodeMk} (Kode MK) • ${nextSeq} (Modul ke-${count + 1})`,
    };
  }

  throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Tipe preview kode tidak dikenali');
}
