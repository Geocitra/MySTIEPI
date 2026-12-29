import { ERROR_CODES, type SubmissionStatus, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';

const UPLOAD_GRACE_MS = 2 * 60 * 1000;

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export type AttendanceWindowState =
  | 'unscheduled'
  | 'not_open'
  | 'open_ontime'
  | 'open_late'
  | 'closed';

export interface AttendanceWindowEvaluation {
  state: AttendanceWindowState;
  status: 'hadir' | 'terlambat';
  lateMinutes: number;
  opensAt: Date | null;
  lateAfterAt: Date | null;
  closesAt: Date | null;
}

export function evaluateAttendanceWindow(params: {
  now: Date;
  deliveryMode: 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
  attendanceGateMode?: string;
  unlockAt: Date | null;
  lockAt: Date | null;
  openBeforeMin: number;
  toleranceMin: number;
}): AttendanceWindowEvaluation {
  const { now, deliveryMode, attendanceGateMode, unlockAt, lockAt, openBeforeMin, toleranceMin } = params;
  if (attendanceGateMode === 'lecturer_manual') {
    return {
      state: 'not_open',
      status: 'hadir',
      lateMinutes: 0,
      opensAt: null,
      lateAfterAt: null,
      closesAt: lockAt,
    };
  }
  if (!unlockAt && !lockAt) {
    return {
      state: 'unscheduled',
      status: 'hadir',
      lateMinutes: 0,
      opensAt: null,
      lateAfterAt: null,
      closesAt: null,
    };
  }

  const isScheduledSync = deliveryMode !== 'ONLINE_ASYNC';
  const opensAt = unlockAt
    ? new Date(unlockAt.getTime() - (isScheduledSync ? openBeforeMin * 60 * 1000 : 0))
    : null;
  const lateAfterAt =
    unlockAt && isScheduledSync ? new Date(unlockAt.getTime() + toleranceMin * 60 * 1000) : null;

  if (opensAt && now.getTime() < opensAt.getTime()) {
    return {
      state: 'not_open',
      status: 'hadir',
      lateMinutes: 0,
      opensAt,
      lateAfterAt,
      closesAt: lockAt,
    };
  }

  if (lockAt && now.getTime() > lockAt.getTime()) {
    return {
      state: 'closed',
      status: 'hadir',
      lateMinutes: 0,
      opensAt,
      lateAfterAt,
      closesAt: lockAt,
    };
  }

  if (lateAfterAt && unlockAt && now.getTime() > lateAfterAt.getTime()) {
    const lateMinutes = Math.max(1, Math.ceil((now.getTime() - unlockAt.getTime()) / 60_000));
    return {
      state: 'open_late',
      status: 'terlambat',
      lateMinutes,
      opensAt,
      lateAfterAt,
      closesAt: lockAt,
    };
  }

  return {
    state: 'open_ontime',
    status: 'hadir',
    lateMinutes: 0,
    opensAt,
    lateAfterAt,
    closesAt: lockAt,
  };
}

export interface SubmissionTimingEvaluation {
  isLate: boolean;
  lateMinutes: number;
  penaltyPercent: number;
}

export function evaluateSubmissionTiming(params: {
  now: Date;
  deadlineAt: Date;
  hardCutoffAt: Date | null;
  allowLate: boolean;
  lateSubmissionMode: 'reject' | 'allow_penalty' | 'require_approval';
  latePenaltyPerDay: number;
  approvedExtendedDeadline: Date | null;
}): SubmissionTimingEvaluation {
  const {
    now,
    deadlineAt,
    hardCutoffAt,
    allowLate,
    lateSubmissionMode,
    latePenaltyPerDay,
    approvedExtendedDeadline,
  } = params;

  if (approvedExtendedDeadline && now.getTime() <= approvedExtendedDeadline.getTime()) {
    return { isLate: false, lateMinutes: 0, penaltyPercent: 0 };
  }

  if (now.getTime() <= deadlineAt.getTime() + UPLOAD_GRACE_MS) {
    return { isLate: false, lateMinutes: 0, penaltyPercent: 0 };
  }

  if (hardCutoffAt && now.getTime() > hardCutoffAt.getTime()) {
    throw new AppError(
      409,
      ERROR_CODES.DEADLINE_PASSED,
      'Batas akhir pengumpulan tugas telah ditutup permanen'
    );
  }

  if (!allowLate || lateSubmissionMode === 'reject') {
    throw new AppError(
      409,
      ERROR_CODES.DEADLINE_PASSED,
      'Batas waktu pengumpulan tugas telah lewat'
    );
  }

  if (lateSubmissionMode === 'require_approval') {
    throw new AppError(
      409,
      ERROR_CODES.DEADLINE_PASSED,
      'Tugas melewati batas waktu. Ajukan Izin/Dispensasi untuk perpanjangan deadline.'
    );
  }

  const lateMs = now.getTime() - deadlineAt.getTime();
  const lateMinutes = Math.max(1, Math.ceil(lateMs / 60000));
  const lateDays = Math.max(1, Math.ceil(lateMinutes / 1440));
  const penaltyPercent = Math.min(100, lateDays * latePenaltyPerDay);

  return {
    isLate: true,
    lateMinutes,
    penaltyPercent,
  };
}

const VALID_SUBMISSION_TRANSITIONS: Record<SubmissionStatus, readonly SubmissionStatus[]> = {
  submitted: ['graded', 'revision_needed'],
  revision_needed: ['submitted', 'graded'],
  graded: [],
};

export function assertValidSubmissionTransition(
  from: SubmissionStatus,
  to: SubmissionStatus
): void {
  const allowed = VALID_SUBMISSION_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Transisi status submission dari '${from}' ke '${to}' tidak diizinkan`
    );
  }
}


async function assertSesiLecturerOwnership(
  sesiId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const sesi = await prisma.sesiKuliah.findUnique({
    where: { id: sesiId },
    include: {
      kelas: {
        select: {
          id: true,
          dosen: { select: { userId: true } },
        },
      },
    },
  });
  if (!sesi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tidak ditemukan');
  }
  if (actorRole === 'dosen' && sesi.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }
  return sesi;
}


export { assertSesiLecturerOwnership };
