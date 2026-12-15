import type { SesiKuliahItem } from '../../../lib/studentApi';

export function formatCountdown(diffMs: number): string {
  if (diffMs <= 0) return '00d';
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}j ${mins}m ${secs}d`;
  if (mins > 0) return `${mins}m ${secs}d`;
  return `${secs}d`;
}

export function getTabLabel(pertemuanKe: number): string {
  return pertemuanKe === 0 ? 'Pendahuluan' : `Sesi ${pertemuanKe}`;
}

export function computeSessionWindow(
  s: SesiKuliahItem,
  nowMs: number,
  openBeforeMin = 15,
  toleranceMin = 15
) {
  if (s.attendanceGateMode === 'lecturer_manual') {
    return { state: 'not_open' as const, opensAt: null, lateAfterAt: null, closesAt: null };
  }
  const unlockMs = s.unlockAt ? new Date(s.unlockAt).getTime() : null;
  const lockMs = s.lockAt ? new Date(s.lockAt).getTime() : null;
  if (!unlockMs && !lockMs) {
    return { state: 'unscheduled' as const, opensAt: null, lateAfterAt: null, closesAt: null };
  }
  const isSync = s.deliveryMode !== 'ONLINE_ASYNC';
  const opensAt = unlockMs ? new Date(unlockMs - (isSync ? openBeforeMin * 60_000 : 0)) : null;
  const lateAfterAt = unlockMs && isSync ? new Date(unlockMs + toleranceMin * 60_000) : null;
  const closesAt = lockMs ? new Date(lockMs) : null;
  if (opensAt && nowMs < opensAt.getTime()) {
    return { state: 'not_open' as const, opensAt, lateAfterAt, closesAt };
  }
  if (lockMs && nowMs > lockMs) {
    return { state: 'closed' as const, opensAt, lateAfterAt, closesAt };
  }
  if (lateAfterAt && nowMs > lateAfterAt.getTime()) {
    return { state: 'open_late' as const, opensAt, lateAfterAt, closesAt };
  }
  return { state: 'open_ontime' as const, opensAt, lateAfterAt, closesAt };
}
