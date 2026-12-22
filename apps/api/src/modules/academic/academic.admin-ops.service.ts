import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type CreateAcademicCalendarEventInput,
  type CreateAnnouncementInput,
  type SiadakImportKrsInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { MAX_SKS_PER_SEMESTER } from './academic.helpers.js';

export async function siadakImportKrs(
  input: SiadakImportKrsInput,
  actorUserId: string,
  ip?: string
) {
  let importedCount = 0;
  let skippedCount = 0;
  const errors: Array<{ row_index: number; nim: string; kode_mk: string; reason: string }> = [];

  for (let i = 0; i < input.rows.length; i++) {
    const row = input.rows[i];
    try {
      const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        const mhs = await tx.mahasiswaProfile.findUnique({
          where: { nim: row.nim },
          select: { id: true, statusAkademik: true },
        });
        if (!mhs) throw new Error(`NIM ${row.nim} tidak ditemukan`);
        if (mhs.statusAkademik !== 'aktif') {
          throw new Error(`Mahasiswa ${row.nim} berstatus ${mhs.statusAkademik}`);
        }

        const ta = await tx.tahunAkademik.findUnique({
          where: { kode: row.kode_tahun_akademik },
          select: { id: true },
        });
        if (!ta) throw new Error(`Tahun akademik ${row.kode_tahun_akademik} tidak ditemukan`);

        const mk = await tx.mataKuliah.findUnique({
          where: { kodeMk: row.kode_mk },
          select: { id: true, sks: true },
        });
        if (!mk) throw new Error(`Mata kuliah ${row.kode_mk} tidak ditemukan`);

        const kelas = await tx.kelasKuliah.findUnique({
          where: {
            mataKuliahId_tahunAkademikId_namaKelas: {
              mataKuliahId: mk.id,
              tahunAkademikId: ta.id,
              namaKelas: row.nama_kelas,
            },
          },
          select: { id: true, kuota: true, isActive: true },
        });
        if (!kelas) {
          throw new Error(`Kelas ${row.kode_mk} (${row.nama_kelas}) tidak ditemukan`);
        }
        if (!kelas.isActive) {
          throw new Error(`Kelas ${row.kode_mk} (${row.nama_kelas}) berstatus non-aktif`);
        }

        const existing = await tx.enrollment.findUnique({
          where: { mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId: kelas.id } },
        });

        if (existing && existing.status === 'approved') {
          return 'skipped' as const;
        }

        const activeCount = await tx.enrollment.count({
          where: { kelasId: kelas.id, status: { in: ['draft', 'approved'] } },
        });
        if (!existing && activeCount >= kelas.kuota) {
          throw new Error(`Kuota kelas ${row.kode_mk} (${row.nama_kelas}) penuh`);
        }

        const duplicateCourse = await tx.enrollment.findFirst({
          where: {
            mahasiswaId: mhs.id,
            kelasId: { not: kelas.id },
            status: { in: ['draft', 'approved'] },
            kelas: { mataKuliahId: mk.id, tahunAkademikId: ta.id },
          },
          select: { id: true },
        });
        if (duplicateCourse) {
          throw new Error(`Mahasiswa ${row.nim} sudah terdaftar di kelas lain untuk ${row.kode_mk}`);
        }

        if (!existing || existing.status === 'dropped') {
          const semEnrs = await tx.enrollment.findMany({
            where: {
              mahasiswaId: mhs.id,
              status: { in: ['draft', 'approved'] },
              kelas: { tahunAkademikId: ta.id },
            },
            select: { kelas: { select: { mataKuliah: { select: { sks: true } } } } },
          });
          const curSks = semEnrs.reduce((s, e) => s + (e.kelas.mataKuliah.sks ?? 0), 0);
          if (curSks + mk.sks > MAX_SKS_PER_SEMESTER) {
            throw new Error(
              `Batas maksimal ${MAX_SKS_PER_SEMESTER} SKS terlampaui untuk NIM ${row.nim} (${curSks} + ${mk.sks} SKS)`
            );
          }
        }

        if (existing && (existing.status === 'draft' || existing.status === 'dropped')) {
          await tx.enrollment.update({
            where: { id: existing.id },
            data: { status: 'approved', approvedAt: new Date(), droppedAt: null },
          });
          return 'imported' as const;
        }

        await tx.enrollment.create({
          data: {
            mahasiswaId: mhs.id,
            kelasId: kelas.id,
            status: 'approved',
            approvedAt: new Date(),
          },
        });
        return 'imported' as const;
      });

      if (result === 'imported') importedCount++;
      else skippedCount++;
    } catch (err) {
      errors.push({
        row_index: i + 1,
        nim: row.nim,
        kode_mk: row.kode_mk,
        reason: err instanceof Error ? err.message : 'Gagal memproses baris',
      });
    }
  }

  await recordActivityLog({
    userId: actorUserId,
    action: 'SIADAK_KRS_IMPORTED',
    entityType: 'enrollments',
    metadata: { total: input.rows.length, importedCount, skippedCount, errorCount: errors.length },
    ipAddress: ip,
  });

  return {
    total: input.rows.length,
    imported_count: importedCount,
    skipped_count: skippedCount,
    errors,
  };
}

export async function listAnnouncements(
  userRole: UserRole,
  kelasId?: string,
  actorUserId?: string
) {
  if (kelasId) {
    if (userRole === 'dosen' && actorUserId) {
      const owned = await prisma.kelasKuliah.findFirst({
        where: { id: kelasId, dosen: { userId: actorUserId } },
        select: { id: true },
      });
      if (!owned) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak mengampu kelas ini');
      }
    } else if (userRole === 'mahasiswa' && actorUserId) {
      const enrolled = await prisma.enrollment.findFirst({
        where: { kelasId, status: 'approved', mahasiswa: { userId: actorUserId } },
        select: { id: true },
      });
      if (!enrolled) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan peserta terdaftar pada kelas ini');
      }
    } else if (!hasAnyRole(userRole, ROLE_GROUPS.ACADEMIC_ADMIN)) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses pengumuman kelas ditolak');
    }

    return prisma.announcement.findMany({
      where: {
        OR: [
          { kelasId },
          { AND: [{ kelasId: null }, { OR: [{ targetRole: 'all' }, { targetRole: userRole }] }] },
        ],
      },
      orderBy: { publishedAt: 'desc' },
      take: 50,
    });
  }

  return prisma.announcement.findMany({
    where: {
      kelasId: null,
      OR: [{ targetRole: 'all' }, { targetRole: userRole }],
    },
    orderBy: { publishedAt: 'desc' },
    take: 50,
  });
}

export async function createAnnouncement(
  input: CreateAnnouncementInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  if (actorRole === 'dosen') {
    if (!input.kelas_id) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Dosen wajib memilih kelas tujuan untuk pengumuman kelas'
      );
    }
    const kelas = await prisma.kelasKuliah.findFirst({
      where: { id: input.kelas_id, dosen: { userId: actorUserId } },
      select: { id: true },
    });
    if (!kelas) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
    }
  }

  const announcement = await prisma.announcement.create({
    data: {
      judul: input.judul,
      konten: input.konten,
      targetRole: actorRole === 'dosen' ? 'mahasiswa' : input.target_role,
      prodiId: input.prodi_id ?? null,
      kelasId: input.kelas_id ?? null,
      createdById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'ANNOUNCEMENT_CREATED',
    entityType: 'announcements',
    entityId: announcement.id,
    metadata: { kelasId: announcement.kelasId },
    ipAddress: ip,
  });

  return announcement;
}


export async function getAdminAcademicOverview() {
  const [
    pmbPending,
    ticketsOpen,
    dataChangePending,
    activeKelasCount,
    activeTahunAkademik,
  ] = await Promise.all([
    prisma.pmbApplicant.count({
      where: { status: { in: ['pending_payment', 'verified', 'revision_needed', 'selection_test'] } },
    }),
    prisma.publicTicket.count({
      where: { status: { in: ['open', 'in_review'] } },
    }),
    prisma.dataChangeRequest.count({
      where: { status: 'pending' },
    }),
    prisma.kelasKuliah.count({
      where: { isActive: true },
    }),
    prisma.tahunAkademik.findFirst({
      where: { isActive: true },
      select: { id: true, kode: true, nama: true },
    }),
  ]);

  return {
    pmb_pending_count: pmbPending,
    tickets_open_count: ticketsOpen,
    data_change_pending_count: dataChangePending,
    active_kelas_count: activeKelasCount,
    active_tahun_akademik: activeTahunAkademik,
  };
}

export async function listAcademicCalendarEvents(tahunAkademikId?: string, includeDraft = false) {
  const periods = await prisma.tahunAkademik.findMany({
    orderBy: { kode: 'desc' },
    select: { id: true, kode: true, nama: true, isActive: true, krsStartAt: true, krsEndAt: true },
  });

  const targetPeriod =
    (tahunAkademikId ? periods.find((p) => p.id === tahunAkademikId) : undefined) ??
    periods.find((p) => p.isActive) ??
    periods[0] ??
    null;

  if (!targetPeriod) {
    return { periods: [], selected_period_id: null, events: [] };
  }

  const events = await prisma.academicCalendarEvent.findMany({
    where: {
      tahunAkademikId: targetPeriod.id,
      ...(includeDraft ? {} : { isPublished: true }),
    },
    orderBy: [{ tanggalMulai: 'asc' }, { createdAt: 'asc' }],
  });

  return {
    periods,
    selected_period_id: targetPeriod.id,
    events,
  };
}

export async function createAcademicCalendarEvent(
  input: CreateAcademicCalendarEventInput,
  actorUserId: string,
  ip?: string
) {
  const event = await prisma.academicCalendarEvent.create({
    data: {
      tahunAkademikId: input.tahun_akademik_id,
      judul: input.judul,
      kategori: input.kategori,
      tanggalMulai: input.tanggal_mulai,
      tanggalSelesai: input.tanggal_selesai,
      deskripsi: input.deskripsi ?? null,
      isPublished: input.is_published,
      createdById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'ACADEMIC_CALENDAR_EVENT_CREATED',
    entityType: 'academic_calendar_events',
    entityId: event.id,
    ipAddress: ip,
  });

  return event;
}

export async function deleteAcademicCalendarEvent(
  eventId: string,
  actorUserId: string,
  ip?: string
) {
  await prisma.academicCalendarEvent.delete({ where: { id: eventId } });
  await recordActivityLog({
    userId: actorUserId,
    action: 'ACADEMIC_CALENDAR_EVENT_DELETED',
    entityType: 'academic_calendar_events',
    entityId: eventId,
    ipAddress: ip,
  });
}

