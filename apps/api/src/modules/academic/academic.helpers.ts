import { ERROR_CODES, type EnrollmentStatus } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';

export const MAX_SKS_PER_SEMESTER = 24;

function parseTimeToMinutes(hhmm?: string | null): number | null {
  if (!hhmm) return null;
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function isScheduleOverlapping(
  a: { hari?: string | null; jamMulai?: string | null; jamSelesai?: string | null },
  b: { hari?: string | null; jamMulai?: string | null; jamSelesai?: string | null }
): boolean {
  if (!a.hari || !b.hari) return false;
  if (a.hari.trim().toLowerCase() !== b.hari.trim().toLowerCase()) return false;
  const aStart = parseTimeToMinutes(a.jamMulai);
  const aEnd = parseTimeToMinutes(a.jamSelesai);
  const bStart = parseTimeToMinutes(b.jamMulai);
  const bEnd = parseTimeToMinutes(b.jamSelesai);
  if (aStart === null || aEnd === null || bStart === null || bEnd === null) return false;
  if (aEnd <= aStart || bEnd <= bStart) return false;
  return aStart < bEnd && bStart < aEnd;
}

function hasExamSlotConflict(slotA?: string | null, slotB?: string | null): boolean {
  const a = slotA?.trim().toUpperCase();
  const b = slotB?.trim().toUpperCase();
  if (!a || !b) return false;
  return a === b;
}

export type CourseHistoryStatus = 'SUDAH_LULUS' | 'MENGULANG' | 'BELUM_DITEMPUH';

export interface CourseHistoryInfo {
  status: CourseHistoryStatus;
  nilai_huruf: string | null;
}

async function getStudentCourseHistoryMap(
  mahasiswaId: string
): Promise<Map<string, CourseHistoryInfo>> {
  const historyRows = await prisma.enrollment.findMany({
    where: {
      mahasiswaId,
      nilaiAkhir: { is: { isFinalized: true } },
    },
    select: {
      kelas: { select: { mataKuliahId: true } },
      nilaiAkhir: { select: { nilaiHuruf: true, isLulus: true } },
    },
    orderBy: { enrolledAt: 'desc' },
  });

  const historyMap = new Map<string, CourseHistoryInfo>();
  for (const row of historyRows) {
    if (!row.nilaiAkhir) continue;
    const mkId = row.kelas.mataKuliahId;
    const nextStatus: CourseHistoryStatus = row.nilaiAkhir.isLulus ? 'SUDAH_LULUS' : 'MENGULANG';
    const existing = historyMap.get(mkId);
    // Preserve SUDAH_LULUS if the student passed in another attempt
    if (!existing || (existing.status !== 'SUDAH_LULUS' && nextStatus === 'SUDAH_LULUS')) {
      historyMap.set(mkId, {
        status: nextStatus,
        nilai_huruf: row.nilaiAkhir.nilaiHuruf,
      });
    }
  }
  return historyMap;
}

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


export { isScheduleOverlapping, hasExamSlotConflict, getStudentCourseHistoryMap };
