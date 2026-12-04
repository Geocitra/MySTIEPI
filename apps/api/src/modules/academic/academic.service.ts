import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type CreateAcademicCalendarEventInput,
  type CreateAnnouncementInput,
  type CreateKelasKuliahInput,
  type CreateMataKuliahInput,
  type CreateProdiInput,
  type CreateTahunAkademikInput,
  type EnrollmentStatus,
  type EnrollKrsInput,
  type SiadakImportKrsInput,
  type UpdateKelasKuliahInput,
  type UpdateProdiInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

const VALID_ENROLLMENT_TRANSITIONS: Record<EnrollmentStatus, readonly EnrollmentStatus[]> = {
  draft: ['approved', 'dropped'],
  approved: ['dropped'],
  dropped: [],
};

export function assertValidEnrollmentTransition(
  from: EnrollmentStatus,
  to: EnrollmentStatus
): void {
  if (from === to) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Status enrollment sudah berada di '${to}'`
    );
  }
  const allowed = VALID_ENROLLMENT_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Transisi status enrollment dari '${from}' ke '${to}' tidak diizinkan`
    );
  }
}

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
    select: { id: true },
  });
  if (!prodi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan');
  }

  const mk = await prisma.mataKuliah.create({
    data: {
      prodiId: input.prodi_id,
      kodeMk: input.kode_mk,
      namaMk: input.nama_mk,
      sks: input.sks,
      semesterPaket: input.semester_paket,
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

export async function listKelasKuliahs(options?: {
  tahunAkademikId?: string;
  prodiId?: string;
  includeInactive?: boolean;
  actorUserId?: string;
  actorRole?: UserRole;
}) {
  let effectiveProdiId = options?.prodiId;
  let onlyActive = !options?.includeInactive;

  if (options?.actorRole === 'mahasiswa' && options.actorUserId) {
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: options.actorUserId },
      select: { prodiId: true },
    });
    if (mhs?.prodiId) {
      effectiveProdiId = mhs.prodiId;
    }
    onlyActive = true;
  }

  return prisma.kelasKuliah.findMany({
    where: {
      ...(options?.tahunAkademikId ? { tahunAkademikId: options.tahunAkademikId } : {}),
      ...(onlyActive ? { isActive: true } : {}),
      ...(effectiveProdiId ? { mataKuliah: { prodiId: effectiveProdiId } } : {}),
    },
    include: {
      mataKuliah: {
        select: {
          id: true,
          kodeMk: true,
          namaMk: true,
          sks: true,
          prodi: { select: { id: true, kodeProdi: true, namaProdi: true, jenjang: true } },
        },
      },
      tahunAkademik: { select: { id: true, kode: true, nama: true } },
      dosen: {
        select: {
          id: true,
          nidn: true,
          user: { select: { namaLengkap: true } },
        },
      },
      _count: {
        select: { enrollments: { where: { status: { in: ['draft', 'approved'] } } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createKelasKuliah(
  input: CreateKelasKuliahInput,
  actorUserId: string,
  ip?: string
) {
  const totalBobot =
    input.bobot_presensi + input.bobot_tugas + input.bobot_uts + input.bobot_uas;
  if (totalBobot !== 100) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Total bobot penilaian harus tepat 100%'
    );
  }

  const [mk, ta, dosen] = await Promise.all([
    prisma.mataKuliah.findUnique({ where: { id: input.mata_kuliah_id }, select: { id: true, kodeMk: true } }),
    prisma.tahunAkademik.findUnique({ where: { id: input.tahun_akademik_id }, select: { id: true } }),
    prisma.dosenProfile.findUnique({ where: { id: input.dosen_id }, select: { id: true } }),
  ]);

  if (!mk) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Mata kuliah tidak ditemukan');
  if (!ta) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tahun akademik tidak ditemukan');
  if (!dosen) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Dosen tidak ditemukan');

  const kelas = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const createdKelas = await tx.kelasKuliah.create({
      data: {
        mataKuliahId: input.mata_kuliah_id,
        tahunAkademikId: input.tahun_akademik_id,
        dosenId: input.dosen_id,
        namaKelas: input.nama_kelas,
        kuota: input.kuota,
        bobotPresensi: input.bobot_presensi,
        bobotTugas: input.bobot_tugas,
        bobotUts: input.bobot_uts,
        bobotUas: input.bobot_uas,
      },
    });

    await tx.discussion.create({
      data: {
        kelasId: createdKelas.id,
        nama: `Grup Kelas ${mk.kodeMk} (${input.nama_kelas})`,
        tipe: 'grup_kelas',
      },
    });

    return createdKelas;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KELAS_KULIAH_CREATED',
    entityType: 'kelas_kuliahs',
    entityId: kelas.id,
    ipAddress: ip,
  });

  return kelas;
}

export async function updateKelasKuliah(
  kelasId: string,
  input: UpdateKelasKuliahInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.kelasKuliah.findUnique({
    where: { id: kelasId },
    include: {
      _count: { select: { enrollments: { where: { status: { in: ['draft', 'approved'] } } } } },
    },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Kelas kuliah tidak ditemukan');
  }

  const nextPresensi = input.bobot_presensi ?? existing.bobotPresensi;
  const nextTugas = input.bobot_tugas ?? existing.bobotTugas;
  const nextUts = input.bobot_uts ?? existing.bobotUts;
  const nextUas = input.bobot_uas ?? existing.bobotUas;
  if (nextPresensi + nextTugas + nextUts + nextUas !== 100) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Total bobot penilaian harus tepat 100%');
  }

  if (input.kuota !== undefined && input.kuota < existing._count.enrollments) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      `Kuota tidak boleh lebih kecil dari jumlah peserta aktif (${existing._count.enrollments})`
    );
  }

  if (input.dosen_id) {
    const dosen = await prisma.dosenProfile.findUnique({
      where: { id: input.dosen_id },
      select: { id: true },
    });
    if (!dosen) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Dosen tidak ditemukan');
    }
  }

  const updated = await prisma.kelasKuliah.update({
    where: { id: kelasId },
    data: {
      ...(input.dosen_id !== undefined ? { dosenId: input.dosen_id } : {}),
      ...(input.nama_kelas !== undefined ? { namaKelas: input.nama_kelas } : {}),
      ...(input.kuota !== undefined ? { kuota: input.kuota } : {}),
      ...(input.bobot_presensi !== undefined ? { bobotPresensi: input.bobot_presensi } : {}),
      ...(input.bobot_tugas !== undefined ? { bobotTugas: input.bobot_tugas } : {}),
      ...(input.bobot_uts !== undefined ? { bobotUts: input.bobot_uts } : {}),
      ...(input.bobot_uas !== undefined ? { bobotUas: input.bobot_uas } : {}),
      ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KELAS_KULIAH_UPDATED',
    entityType: 'kelas_kuliahs',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}

export async function enrollKrs(
  actorUserId: string,
  actorRole: UserRole,
  input: EnrollKrsInput,
  ip?: string
) {
  let targetMahasiswaId = input.mahasiswa_id;
  let studentProdiId: string | null = null;

  if (actorRole === 'mahasiswa') {
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true, statusAkademik: true, prodiId: true },
    });
    if (!mhs) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
    }
    if (mhs.statusAkademik !== 'aktif') {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        `Mahasiswa berstatus '${mhs.statusAkademik}' tidak dapat melakukan KRS`
      );
    }
    targetMahasiswaId = mhs.id;
    studentProdiId = mhs.prodiId;
  } else if (!targetMahasiswaId) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'mahasiswa_id wajib diisi oleh admin');
  }

  const enrollment = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const lockedRows = await tx.$queryRaw<
      Array<{
        id: string;
        kuota: number;
        mata_kuliah_id: string;
        tahun_akademik_id: string;
        is_active: boolean;
      }>
    >`SELECT id, kuota, mata_kuliah_id, tahun_akademik_id, is_active FROM kelas_kuliahs WHERE id = ${input.kelas_id}::uuid FOR UPDATE`;

    const kelas = lockedRows[0];
    if (!kelas || !kelas.is_active) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Kelas kuliah tidak ditemukan atau non-aktif');
    }

    if (actorRole === 'mahasiswa' && studentProdiId) {
      const mk = await tx.mataKuliah.findUnique({
        where: { id: kelas.mata_kuliah_id },
        select: { prodiId: true },
      });
      if (mk && mk.prodiId !== studentProdiId) {
        throw new AppError(
          403,
          ERROR_CODES.FORBIDDEN,
          'Kelas ini bukan bagian dari Program Studi Anda'
        );
      }
    }

    if (actorRole !== 'admin_akademik') {
      const ta = await tx.tahunAkademik.findUnique({
        where: { id: kelas.tahun_akademik_id },
      });
      const now = new Date();
      if (!ta || !ta.isActive || now < ta.krsStartAt || now > ta.krsEndAt) {
        throw new AppError(409, ERROR_CODES.KRS_CLOSED, 'Periode pengisian KRS sedang tutup');
      }
    }

    const activeCount = await tx.enrollment.count({
      where: {
        kelasId: kelas.id,
        status: { in: ['draft', 'approved'] },
      },
    });
    if (activeCount >= kelas.kuota) {
      throw new AppError(409, ERROR_CODES.CLASS_QUOTA_FULL, 'Kuota kelas sudah penuh');
    }

    const duplicateCourse = await tx.enrollment.findFirst({
      where: {
        mahasiswaId: targetMahasiswaId,
        status: { in: ['draft', 'approved'] },
        kelas: {
          mataKuliahId: kelas.mata_kuliah_id,
          tahunAkademikId: kelas.tahun_akademik_id,
        },
      },
      select: { id: true },
    });
    if (duplicateCourse) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        'Mahasiswa sudah terdaftar pada mata kuliah ini di semester yang sama'
      );
    }

    const isAutoApproved = actorRole === 'admin_akademik';

    return tx.enrollment.create({
      data: {
        mahasiswaId: targetMahasiswaId,
        kelasId: kelas.id,
        status: isAutoApproved ? 'approved' : 'draft',
        approvedAt: isAutoApproved ? new Date() : null,
      },
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KRS_ENROLLED',
    entityType: 'enrollments',
    entityId: enrollment.id,
    metadata: { status: enrollment.status },
    ipAddress: ip,
  });

  return enrollment;
}

export async function updateEnrollmentStatus(
  enrollmentId: string,
  newStatus: EnrollmentStatus,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      mahasiswa: { select: { dosenPa: { select: { userId: true } } } },
      kelas: { select: { dosen: { select: { userId: true } } } },
    },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data enrollment tidak ditemukan');
  }

  if (actorRole === 'dosen') {
    const isPa = existing.mahasiswa.dosenPa?.userId === actorUserId;
    const isClassLecturer = existing.kelas.dosen.userId === actorUserId;
    if (!isPa && !isClassLecturer) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Anda bukan Dosen PA maupun pengampu kelas untuk KRS ini'
      );
    }
  }

  assertValidEnrollmentTransition(existing.status as EnrollmentStatus, newStatus);

  const updated = await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: {
      status: newStatus,
      ...(newStatus === 'approved' ? { approvedAt: new Date() } : {}),
      ...(newStatus === 'dropped' ? { droppedAt: new Date() } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KRS_STATUS_UPDATED',
    entityType: 'enrollments',
    entityId: updated.id,
    metadata: { from: existing.status, to: newStatus },
    ipAddress: ip,
  });

  return updated;
}

export async function activateTutonForEnrollment(
  enrollmentId: string,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      mahasiswa: { select: { userId: true } },
    },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data enrollment KRS tidak ditemukan');
  }
  if (existing.mahasiswa.userId !== actorUserId) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Anda tidak berhak mengaktivasi Tuton untuk enrollment mahasiswa lain'
    );
  }
  if (existing.status !== 'approved') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Aktivasi Tuton hanya dapat dilakukan untuk KRS berstatus approved'
    );
  }

  const updated = await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: {
      tutonActivatedAt: existing.tutonActivatedAt ?? new Date(),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'STUDENT_TUTON_ACTIVATED',
    entityType: 'enrollments',
    entityId: updated.id,
    metadata: { kelasId: updated.kelasId, tutonActivatedAt: updated.tutonActivatedAt },
    ipAddress: ip,
  });

  return updated;
}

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
          select: { id: true },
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
          select: { id: true, kuota: true },
        });
        if (!kelas) {
          throw new Error(`Kelas ${row.kode_mk} (${row.nama_kelas}) tidak ditemukan`);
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

        if (existing && existing.status === 'draft') {
          await tx.enrollment.update({
            where: { id: existing.id },
            data: { status: 'approved', approvedAt: new Date() },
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

export async function listAnnouncements(userRole: UserRole, kelasId?: string) {
  if (kelasId) {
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

export async function getMyKrs(actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  return prisma.enrollment.findMany({
    where: { mahasiswaId: mhs.id, status: { in: ['draft', 'approved'] } },
    include: {
      kelas: {
        include: {
          mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
          tahunAkademik: { select: { kode: true, nama: true, isActive: true } },
          dosen: { select: { nidn: true, user: { select: { namaLengkap: true } } } },
        },
      },
    },
    orderBy: { enrolledAt: 'desc' },
  });
}

export async function listEnrollmentsByKelas(
  kelasId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  if (actorRole === 'dosen') {
    const kelas = await prisma.kelasKuliah.findFirst({
      where: { id: kelasId, dosen: { userId: actorUserId } },
      select: { id: true },
    });
    if (!kelas) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
    }
  }

  return prisma.enrollment.findMany({
    where: { kelasId },
    include: {
      mahasiswa: {
        select: { id: true, nim: true, angkatan: true, user: { select: { namaLengkap: true, email: true } } },
      },
      nilaiAkhir: {
        select: {
          id: true,
          skorPresensi: true,
          skorTugas: true,
          skorUts: true,
          skorUas: true,
          skorTotal: true,
          nilaiHuruf: true,
          isFinalized: true,
        },
      },
    },
    orderBy: { enrolledAt: 'asc' },
  });
}

export async function getStudentAcademicOverview(actorUserId: string) {
  const [mhs, policy] = await Promise.all([
    prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true },
    }),
    prisma.academicPolicy.findFirst({
      where: { isDefault: true },
      select: { minAttendancePercent: true },
    }),
  ]);

  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const minAttendancePercent = policy?.minAttendancePercent ?? 75;

  const enrollments = await prisma.enrollment.findMany({
    where: { mahasiswaId: mhs.id, status: { in: ['draft', 'approved'] } },
    select: {
      kelas: {
        select: {
          id: true,
          namaKelas: true,
          mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
        },
      },
    },
  });

  const kelasIds = enrollments.map((e) => e.kelas.id);
  const kelasMap = new Map(enrollments.map((e) => [e.kelas.id, e.kelas]));

  if (kelasIds.length === 0) {
    return {
      min_attendance_percent: minAttendancePercent,
      upcoming_tasks: [],
      upcoming_sessions: [],
      exams: [],
    };
  }

  const [sesis, presensis, tugasList, examList] = await Promise.all([
    prisma.sesiKuliah.findMany({
      where: { kelasId: { in: kelasIds } },
      select: {
        id: true,
        kelasId: true,
        pertemuanKe: true,
        judul: true,
        deliveryMode: true,
        unlockAt: true,
        lockAt: true,
      },
      orderBy: [{ unlockAt: 'asc' }, { pertemuanKe: 'asc' }],
    }),
    prisma.presensi.findMany({
      where: {
        mahasiswaId: mhs.id,
        sesi: { kelasId: { in: kelasIds } },
        status: { in: ['hadir', 'terlambat', 'izin', 'sakit'] },
      },
      select: { sesiId: true, sesi: { select: { kelasId: true } } },
    }),
    prisma.tugas.findMany({
      where: { kelasId: { in: kelasIds } },
      include: {
        kelas: {
          select: {
            id: true,
            namaKelas: true,
            mataKuliah: { select: { kodeMk: true, namaMk: true } },
          },
        },
        submissions: {
          where: { mahasiswaId: mhs.id },
          select: { id: true, status: true, nilai: true, submittedAt: true },
        },
      },
      orderBy: { deadlineAt: 'asc' },
    }),
    prisma.exam.findMany({
      where: { kelasId: { in: kelasIds } },
      include: {
        attempts: {
          where: { userId: actorUserId },
          select: { id: true, status: true, skorAkhir: true },
          orderBy: { startedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { windowStart: 'asc' },
    }),
  ]);

  const totalSesiByKelas = new Map<string, number>();
  for (const s of sesis) {
    totalSesiByKelas.set(s.kelasId, (totalSesiByKelas.get(s.kelasId) ?? 0) + 1);
  }
  const attendedByKelas = new Map<string, number>();
  const attendedSesiSet = new Set<string>();
  for (const p of presensis) {
    attendedSesiSet.add(p.sesiId);
    attendedByKelas.set(p.sesi.kelasId, (attendedByKelas.get(p.sesi.kelasId) ?? 0) + 1);
  }

  const attendancePercentByKelas = new Map<string, number>();
  for (const kId of kelasIds) {
    const total = totalSesiByKelas.get(kId) ?? 0;
    const attended = attendedByKelas.get(kId) ?? 0;
    attendancePercentByKelas.set(
      kId,
      total > 0 ? Number(((attended / total) * 100).toFixed(2)) : 100
    );
  }

  const upcomingTasks = tugasList
    .filter((t) => t.submissions.length === 0)
    .map((t) => ({
      id: t.id,
      kelas_id: t.kelasId,
      kode_mk: t.kelas.mataKuliah.kodeMk,
      nama_mk: t.kelas.mataKuliah.namaMk,
      judul: t.judul,
      deadline_at: t.deadlineAt,
      allow_late: t.allowLate,
    }));

  const nowMs = Date.now();
  const upcomingSessions = sesis
    .filter((s) => !s.lockAt || s.lockAt.getTime() >= nowMs)
    .slice(0, 12)
    .map((s) => {
      const kelas = kelasMap.get(s.kelasId);
      return {
        id: s.id,
        kelas_id: s.kelasId,
        kode_mk: kelas?.mataKuliah.kodeMk ?? '',
        nama_mk: kelas?.mataKuliah.namaMk ?? '',
        pertemuan_ke: s.pertemuanKe,
        judul: s.judul,
        delivery_mode: s.deliveryMode,
        unlock_at: s.unlockAt,
        lock_at: s.lockAt,
        attended: attendedSesiSet.has(s.id),
      };
    });

  const exams = examList.map((ex) => {
    const kId = ex.kelasId ?? '';
    const kelas = kelasMap.get(kId);
    const totalSesi = totalSesiByKelas.get(kId) ?? 0;
    const attPct = attendancePercentByKelas.get(kId) ?? 100;
    const attempt = ex.attempts[0] ?? null;
    return {
      id: ex.id,
      kelas_id: kId,
      kode_mk: kelas?.mataKuliah.kodeMk ?? '',
      nama_mk: kelas?.mataKuliah.namaMk ?? '',
      sks: kelas?.mataKuliah.sks ?? 0,
      nama_kelas: kelas?.namaKelas ?? '',
      judul: ex.judul,
      tipe: ex.jenis,
      window_start: ex.windowStart,
      window_end: ex.windowEnd,
      durasi_menit: ex.durasiMenit,
      attendance_percent: attPct,
      eligible_by_attendance: totalSesi === 0 || attPct >= minAttendancePercent,
      attempt: attempt
        ? {
            id: attempt.id,
            status: attempt.status,
            skor_akhir: attempt.skorAkhir ? String(attempt.skorAkhir) : null,
          }
        : null,
    };
  });

  return {
    min_attendance_percent: minAttendancePercent,
    upcoming_tasks: upcomingTasks,
    upcoming_sessions: upcomingSessions,
    exams,
  };
}

export async function listDosenAdvisees(actorUserId: string) {
  const dosen = await prisma.dosenProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!dosen) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil dosen tidak ditemukan');
  }

  return prisma.mahasiswaProfile.findMany({
    where: { dosenPaId: dosen.id },
    select: {
      id: true,
      nim: true,
      angkatan: true,
      statusAkademik: true,
      user: { select: { namaLengkap: true, email: true } },
      prodi: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
      enrollments: {
        select: {
          id: true,
          status: true,
          enrolledAt: true,
          kelas: {
            select: {
              id: true,
              namaKelas: true,
              mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
              tahunAkademik: { select: { kode: true, nama: true, isActive: true } },
            },
          },
        },
        orderBy: { enrolledAt: 'desc' },
      },
    },
    orderBy: { nim: 'asc' },
  });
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
      where: { status: { in: ['draft', 'pending_payment', 'verified'] } },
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

export async function listAcademicCalendarEvents(tahunAkademikId?: string) {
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
    where: { tahunAkademikId: targetPeriod.id, isPublished: true },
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

export async function getStudentSchedule(actorUserId: string, tahunAkademikId?: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: {
      id: true,
      nim: true,
      unitKampus: true,
      user: { select: { namaLengkap: true } },
    },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const periods = await prisma.tahunAkademik.findMany({
    orderBy: { kode: 'desc' },
    select: { id: true, kode: true, nama: true, isActive: true },
  });

  const targetPeriod =
    (tahunAkademikId ? periods.find((p) => p.id === tahunAkademikId) : undefined) ??
    periods.find((p) => p.isActive) ??
    periods[0] ??
    null;

  if (!targetPeriod) {
    return {
      mahasiswa: { nim: mhs.nim, nama_lengkap: mhs.user.namaLengkap, unit_kampus: mhs.unitKampus },
      periods: [],
      selected_period_id: null,
      schedules: [],
    };
  }

  const enrollments = await prisma.enrollment.findMany({
    where: {
      mahasiswaId: mhs.id,
      status: { in: ['approved', 'draft'] },
      kelas: { tahunAkademikId: targetPeriod.id },
    },
    include: {
      kelas: {
        include: {
          mataKuliah: {
            select: { id: true, kodeMk: true, namaMk: true, sks: true, semesterPaket: true },
          },
          tahunAkademik: { select: { id: true, kode: true, nama: true } },
          dosen: {
            select: {
              nidn: true,
              user: { select: { namaLengkap: true, email: true } },
            },
          },
          liveSessions: {
            where: { status: { in: ['scheduled', 'live'] } },
            orderBy: { scheduledAt: 'asc' },
            take: 1,
            select: { id: true, judul: true, roomName: true, scheduledAt: true, status: true },
          },
        },
      },
    },
    orderBy: { enrolledAt: 'asc' },
  });

  const schedules = enrollments.map((enr) => {
    const k = enr.kelas;
    const nextLive = k.liveSessions[0] ?? null;
    return {
      enrollment_id: enr.id,
      kelas_id: k.id,
      nama_kelas: k.namaKelas,
      semester_paket: k.mataKuliah.semesterPaket,
      masa: `${k.tahunAkademik.kode} - ${k.tahunAkademik.nama}`,
      kode_tutor: k.dosen.nidn,
      nama_tutor: k.dosen.user.namaLengkap,
      email_tutor: k.dosen.user.email,
      kode_mk: k.mataKuliah.kodeMk,
      nama_mk: k.mataKuliah.namaMk,
      sks: k.mataKuliah.sks,
      metode: k.metodePembelajaran || 'Tuweb / Tuton',
      lokasi: k.lokasi || 'LMS MySTIEPI (Online)',
      unit_kampus: mhs.unitKampus || 'STIEPI Padang',
      tanggal_mulai: k.tanggalMulai,
      hari: k.hari || '-',
      jam: k.jamMulai && k.jamSelesai ? `${k.jamMulai} - ${k.jamSelesai}` : '-',
      next_live_session: nextLive,
      nim: mhs.nim,
      nama_mahasiswa: mhs.user.namaLengkap,
    };
  });

  return {
    mahasiswa: { nim: mhs.nim, nama_lengkap: mhs.user.namaLengkap, unit_kampus: mhs.unitKampus },
    periods,
    selected_period_id: targetPeriod.id,
    schedules,
  };
}
