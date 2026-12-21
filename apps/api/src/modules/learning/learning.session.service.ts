import {
  ERROR_CODES,
  type CreateSesiKuliahInput,
  type InitTutonTemplateInput,
  type UserRole,
} from '@mystiepi/shared';
export {
  createBahanAjar,
  deleteBahanAjar,
  listRbvBahanAjar,
  trackBahanAjarAccess,
  updateBahanAjar,
} from './learning.material.service.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function listSesiByKelas(
  kelasId: string,
  actorUserId?: string,
  actorRole?: UserRole
) {
  const rows = await prisma.sesiKuliah.findMany({
    where: { kelasId },
    include: {
      subModuls: {
        select: {
          id: true,
          sesiId: true,
          judul: true,
          deskripsi: true,
          urutan: true,
          bahanAjars: {
            select: {
              id: true,
              judul: true,
              tipe: true,
              fileUrl: true,
              urutan: true,
              subModulId: true,
              isLibraryMaster: true,
            },
            orderBy: [{ urutan: 'asc' }, { createdAt: 'asc' }],
          },
        },
        orderBy: [{ urutan: 'asc' }, { createdAt: 'asc' }],
      },
      bahanAjars: {
        select: {
          id: true,
          judul: true,
          tipe: true,
          fileUrl: true,
          urutan: true,
          subModulId: true,
          isLibraryMaster: true,
        },
        orderBy: [{ urutan: 'asc' }, { createdAt: 'asc' }],
      },
      tugasList: {
        select: { id: true, judul: true, deadlineAt: true, allowLate: true },
      },
      discussions: {
        select: { id: true, nama: true, tipe: true, lockAt: true, isGraded: true },
        orderBy: { createdAt: 'asc' },
      },
      exams: {
        select: {
          id: true,
          judul: true,
          jenis: true,
          windowStart: true,
          windowEnd: true,
          durasiMenit: true,
        },
        orderBy: { windowStart: 'asc' },
      },
    },
    orderBy: { pertemuanKe: 'asc' },
  });

  if (actorRole !== 'mahasiswa' || !actorUserId) {
    return rows.map(({ attendancePin, ...rest }) => ({
      ...rest,
      requires_pin: Boolean(attendancePin),
      student_progress: null,
    }));
  }

  const [mhs, policy] = await Promise.all([
    prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true },
    }),
    prisma.academicPolicy.findFirst({
      where: { isDefault: true },
      select: { enforceSessionAttendanceGate: true },
    }),
  ]);

  const [enrollment, feedbackSubmission] = mhs
    ? await Promise.all([
        prisma.enrollment.findUnique({
          where: { mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId } },
          select: { id: true, tataTertibAcceptedAt: true },
        }),
        prisma.tutorFeedbackSubmission.findUnique({
          where: { kelasId_mahasiswaId: { kelasId, mahasiswaId: mhs.id } },
          select: { submittedAt: true },
        }),
      ])
    : [null, null];

  const allMaterialIds = Array.from(
    new Set(
      rows.flatMap((r) => [
        ...r.bahanAjars.map((b) => b.id),
        ...r.subModuls.flatMap((sm) => sm.bahanAjars.map((b) => b.id)),
      ])
    )
  );
  const allDiscussionIds = rows.flatMap((r) => r.discussions.map((d) => d.id));
  const allTugasIds = rows.flatMap((r) => r.tugasList.map((t) => t.id));
  const allExamIds = rows.flatMap((r) => r.exams.map((ex) => ex.id));

  const [presensis, accesses, chatReplies, submissions, examAttempts] = await Promise.all([
    mhs
      ? prisma.presensi.findMany({
          where: { mahasiswaId: mhs.id, sesi: { kelasId } },
          select: { sesiId: true, status: true },
        })
      : Promise.resolve([]),
    allMaterialIds.length > 0
      ? prisma.materialAccess.findMany({
          where: {
            userId: actorUserId,
            bahanAjarId: { in: allMaterialIds },
          },
          select: { bahanAjarId: true },
        })
      : Promise.resolve([]),
    allDiscussionIds.length > 0
      ? prisma.chatMessage.findMany({
          where: { senderId: actorUserId, discussionId: { in: allDiscussionIds } },
          select: { discussionId: true },
          distinct: ['discussionId'],
        })
      : Promise.resolve([]),
    mhs && allTugasIds.length > 0
      ? prisma.tugasSubmission.findMany({
          where: { mahasiswaId: mhs.id, tugasId: { in: allTugasIds } },
          select: { tugasId: true },
        })
      : Promise.resolve([]),
    allExamIds.length > 0
      ? prisma.examAttempt.findMany({
          where: {
            userId: actorUserId,
            examId: { in: allExamIds },
            status: { in: ['submitted', 'auto_submitted', 'graded'] },
          },
          select: { examId: true },
          distinct: ['examId'],
        })
      : Promise.resolve([]),
  ]);

  const presensiBySesi = new Map(presensis.map((p) => [p.sesiId, p.status]));
  const accessedSet = new Set(accesses.map((a) => a.bahanAjarId));
  const repliedSet = new Set(chatReplies.map((c) => c.discussionId));
  const submittedSet = new Set(submissions.map((s) => s.tugasId));
  const attemptedSet = new Set(examAttempts.map((ex) => ex.examId));

  return rows.map(({ attendancePin, ...rest }) => {
    const presensiStatus = presensiBySesi.get(rest.id) ?? null;
    const presensiDone =
      presensiStatus === 'hadir' ||
      presensiStatus === 'terlambat' ||
      presensiStatus === 'izin' ||
      presensiStatus === 'sakit';
    const enforceGate = Boolean(policy?.enforceSessionAttendanceGate);
    const gateReason =
      !enforceGate || rest.pertemuanKe === 0
        ? null
        : !enrollment?.tataTertibAcceptedAt
          ? 'TATA_TERTIB_REQUIRED'
          : !presensiDone
            ? 'ATTENDANCE_REQUIRED'
            : null;
    const sessionUnlocked = gateReason === null;
    return {
      ...rest,
      requires_pin: Boolean(attendancePin),
      student_progress: {
        enrollment_id: enrollment?.id ?? null,
        tata_tertib_accepted: Boolean(enrollment?.tataTertibAcceptedAt),
        tata_tertib_accepted_at: enrollment?.tataTertibAcceptedAt ?? null,
        tutor_feedback_submitted: Boolean(feedbackSubmission),
        enforce_session_gate: enforceGate,
        gate_status: {
          materials_unlocked: sessionUnlocked,
          forum_unlocked: sessionUnlocked,
          reason: gateReason,
        },
        presensi_status: presensiStatus,
        presensi_done: presensiDone,
        accessed_material_ids: rest.bahanAjars
          .map((b) => b.id)
          .filter((id) => accessedSet.has(id)),
        replied_discussion_ids: rest.discussions
          .map((d) => d.id)
          .filter((id) => repliedSet.has(id)),
        submitted_tugas_ids: rest.tugasList
          .map((t) => t.id)
          .filter((id) => submittedSet.has(id)),
        attempted_exam_ids: rest.exams
          .map((ex) => ex.id)
          .filter((id) => attemptedSet.has(id)),
      },
    };
  });
}

export async function initTutonTemplate(
  kelasId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: InitTutonTemplateInput,
  ip?: string
) {
  const kelas = await prisma.kelasKuliah.findUnique({
    where: { id: kelasId },
    select: {
      id: true,
      dosen: { select: { userId: true } },
      mataKuliah: { select: { kodeMk: true, namaMk: true } },
    },
  });
  if (!kelas) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Kelas kuliah tidak ditemukan');
  }
  if (actorRole === 'dosen' && kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  const templateSessions: Array<{ pertemuanKe: number; judul: string; deskripsi: string }> = [
    ...(input.include_pendahuluan
      ? [
          {
            pertemuanKe: 0,
            judul: 'Pendahuluan: RAT, Tata Tertib & Orientasi Tuton',
            deskripsi: `Rancangan Aktivitas Tutorial (RAT), jadwal belajar, serta forum perkenalan untuk ${kelas.mataKuliah.kodeMk} — ${kelas.mataKuliah.namaMk}.`,
          },
        ]
      : []),
    ...Array.from({ length: 8 }, (_, idx) => {
      const no = idx + 1;
      return {
        pertemuanKe: no,
        judul: `Sesi ${no}: Tutorial Online Minggu ${no}`,
        deskripsi: `Materi inisiasi, diskusi aktif, dan evaluasi mandiri pertemuan ke-${no}.`,
      };
    }),
  ];

  const discussionWeeks = new Set([1, 2, 4, 6, 8]);

  const summary = await prisma.$transaction(async (tx) => {
    const existingSessions = await tx.sesiKuliah.findMany({
      where: { kelasId },
      select: { id: true, pertemuanKe: true },
    });
    const sessionByNo = new Map(existingSessions.map((s) => [s.pertemuanKe, s.id]));

    let createdSessionsCount = 0;
    for (const tpl of templateSessions) {
      if (!sessionByNo.has(tpl.pertemuanKe)) {
        const created = await tx.sesiKuliah.create({
          data: {
            kelasId,
            pertemuanKe: tpl.pertemuanKe,
            judul: tpl.judul,
            deskripsi: tpl.deskripsi,
            deliveryMode: input.delivery_mode,
          },
          select: { id: true, pertemuanKe: true },
        });
        sessionByNo.set(created.pertemuanKe, created.id);
        createdSessionsCount++;
      }
    }

    const existingForums = await tx.discussion.findMany({
      where: { kelasId, tipe: 'forum_sesi' },
      select: { sesiId: true },
    });
    const forumSesiIdSet = new Set(
      existingForums.map((f) => f.sesiId).filter((id): id is string => Boolean(id))
    );

    let createdDiscussionsCount = 0;
    for (const weekNo of discussionWeeks) {
      const sesiId = sessionByNo.get(weekNo);
      if (sesiId && !forumSesiIdSet.has(sesiId)) {
        await tx.discussion.create({
          data: {
            kelasId,
            sesiId,
            nama: `Forum Diskusi Sesi ${weekNo}`,
            tipe: 'forum_sesi',
          },
        });
        forumSesiIdSet.add(sesiId);
        createdDiscussionsCount++;
      }
    }

    return {
      created_sessions_count: createdSessionsCount,
      existing_sessions_count: existingSessions.length,
      created_discussions_count: createdDiscussionsCount,
    };
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TUTON_TEMPLATE_INITIALIZED',
    entityType: 'kelas_kuliahs',
    entityId: kelasId,
    metadata: summary,
    ipAddress: ip,
  });

  return summary;
}

export async function assertNoSesiScheduleConflict(params: {
  kelasId: string;
  excludeSesiId?: string;
  deliveryMode: string;
  unlockAt?: Date | null;
  lockAt?: Date | null;
}) {
  const { kelasId, excludeSesiId, deliveryMode, unlockAt, lockAt } = params;
  if (deliveryMode === 'ONLINE_ASYNC' || !unlockAt || !lockAt) return;

  const kelas = await prisma.kelasKuliah.findUnique({
    where: { id: kelasId },
    select: { dosenId: true, tahunAkademikId: true },
  });
  if (!kelas) return;

  const conflicts = await prisma.sesiKuliah.findMany({
    where: {
      ...(excludeSesiId ? { id: { not: excludeSesiId } } : {}),
      deliveryMode: { not: 'ONLINE_ASYNC' },
      unlockAt: { lt: lockAt },
      lockAt: { gt: unlockAt },
      kelas: {
        dosenId: kelas.dosenId,
        tahunAkademikId: kelas.tahunAkademikId,
        isActive: true,
      },
    },
    select: {
      id: true,
      pertemuanKe: true,
      judul: true,
      kelas: { select: { namaKelas: true, mataKuliah: { select: { kodeMk: true } } } },
    },
    take: 1,
  });

  if (conflicts.length > 0) {
    const c = conflicts[0];
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      `Bentrok jadwal sesi dengan ${c.kelas.mataKuliah.kodeMk} (${c.kelas.namaKelas}) Pertemuan ${c.pertemuanKe}: ${c.judul}`
    );
  }
}

export async function createSesiKuliah(
  kelasId: string,
  input: CreateSesiKuliahInput,
  actorUserId: string,
  ip?: string
) {
  await assertNoSesiScheduleConflict({
    kelasId,
    deliveryMode: input.delivery_mode,
    unlockAt: input.unlock_at ?? null,
    lockAt: input.lock_at ?? null,
  });

  const sesi = await prisma.sesiKuliah.create({
    data: {
      kelasId,
      pertemuanKe: input.pertemuan_ke,
      judul: input.judul,
      deskripsi: input.deskripsi ?? null,
      deliveryMode: input.delivery_mode,
      attendanceGateMode: input.attendance_gate_mode ?? 'scheduled_auto',
      unlockAt: input.unlock_at ?? null,
      lockAt: input.lock_at ?? null,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SESI_CREATED',
    entityType: 'sesi_kuliahs',
    entityId: sesi.id,
    ipAddress: ip,
  });

  return sesi;
}

