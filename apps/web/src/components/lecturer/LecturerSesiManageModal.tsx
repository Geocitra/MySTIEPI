import { RescheduleSesiKuliahSchema, UpdateSesiKuliahSchema } from '@mystiepi/shared';
import { CalendarClock, Edit3, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { lecturerApi } from '../../lib/lecturerApi';
import type { SesiKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

function toLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface LecturerSesiManageModalProps {
  sesi: SesiKuliahItem;
  mode: 'edit' | 'reschedule';
  onClose: () => void;
  onSuccess: (notice: string) => Promise<void>;
  onError: (msg: string | null) => void;
}

export function LecturerSesiManageModal({
  sesi,
  mode,
  onClose,
  onSuccess,
  onError,
}: LecturerSesiManageModalProps) {
  const [judul, setJudul] = useState(sesi.judul);
  const [deskripsi, setDeskripsi] = useState(sesi.deskripsi ?? '');
  const [deliveryMode, setDeliveryMode] = useState(sesi.deliveryMode);
  const [gateMode, setGateMode] = useState<'scheduled_auto' | 'lecturer_manual'>(
    sesi.attendanceGateMode === 'lecturer_manual' ? 'lecturer_manual' : 'scheduled_auto'
  );
  const [unlockAt, setUnlockAt] = useState(toLocalInputValue(sesi.unlockAt));
  const [lockAt, setLockAt] = useState(toLocalInputValue(sesi.lockAt));

  const [rescheduleAction, setRescheduleAction] = useState<'move_schedule' | 'convert_async'>(
    'move_schedule'
  );
  const [reason, setReason] = useState('');
  const [preservePresent, setPreservePresent] = useState(true);
  const [resetLateAlpha, setResetLateAlpha] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    onError(null);
    setSubmitting(true);
    try {
      if (mode === 'edit') {
        const parsed = validateWithSchema(UpdateSesiKuliahSchema, {
          judul,
          deskripsi: deskripsi.trim() ? deskripsi.trim() : null,
          delivery_mode: deliveryMode,
          attendance_gate_mode: gateMode,
          unlock_at: unlockAt ? new Date(unlockAt).toISOString() : null,
          lock_at: lockAt ? new Date(lockAt).toISOString() : null,
        });
        if ('message' in parsed) {
          onError(parsed.message);
          return;
        }
        await lecturerApi.updateSesi(sesi.id, parsed.data);
        await onSuccess(`Pertemuan ${sesi.pertemuanKe} berhasil diperbarui.`);
        onClose();
        return;
      }

      if (!unlockAt || !lockAt) {
        onError('Tanggal mulai dan selesai jadwal pengganti wajib diisi.');
        return;
      }
      const parsed = validateWithSchema(RescheduleSesiKuliahSchema, {
        reason,
        action: rescheduleAction,
        new_delivery_mode: rescheduleAction === 'convert_async' ? 'ONLINE_ASYNC' : deliveryMode,
        new_unlock_at: new Date(unlockAt).toISOString(),
        new_lock_at: new Date(lockAt).toISOString(),
        preserve_present_records: preservePresent,
        reset_late_and_alpha: resetLateAlpha,
      });
      if ('message' in parsed) {
        onError(parsed.message);
        return;
      }
      const res = await lecturerApi.rescheduleSesi(sesi.id, parsed.data);
      await onSuccess(
        `Jadwal Pertemuan ${sesi.pertemuanKe} dipindah (${res.data.cleared_presensi_count} presensi lama direset) & pengumuman dikirim ke mahasiswa.`
      );
      onClose();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan sesi');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {mode === 'edit' ? (
              <Edit3 className="h-5 w-5 text-[#18181B]" />
            ) : (
              <CalendarClock className="h-5 w-5 text-[#DC171F]" />
            )}
            <h3 className="font-display text-lg font-extrabold uppercase">
              {mode === 'edit'
                ? `Edit Pertemuan ${sesi.pertemuanKe}`
                : `Pindah Jadwal Pertemuan ${sesi.pertemuanKe}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal sesi"
            className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {mode === 'edit' ? (
            <>
              <input
                type="text"
                required
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Judul pertemuan"
                className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3.5 py-2.5"
              />
              <textarea
                rows={2}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Deskripsi singkat pertemuan (opsional)"
                className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3.5 py-2.5"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={deliveryMode}
                  onChange={(e) => setDeliveryMode(e.target.value as SesiKuliahItem['deliveryMode'])}
                  className="rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3 py-2"
                >
                  <option value="ONLINE_ASYNC">Online Asinkron (Tuton)</option>
                  <option value="ONLINE_SYNC">Online Sinkron (Live)</option>
                  <option value="OFFLINE_CAMPUS">Tatap Muka Kampus</option>
                </select>
                <select
                  value={gateMode}
                  onChange={(e) =>
                    setGateMode(e.target.value as 'scheduled_auto' | 'lecturer_manual')
                  }
                  className="rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3 py-2"
                >
                  <option value="scheduled_auto">Presensi Buka Otomatis Jadwal</option>
                  <option value="lecturer_manual">Presensi Dibuka Manual Dosen</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <select
                value={rescheduleAction}
                onChange={(e) =>
                  setRescheduleAction(e.target.value as 'move_schedule' | 'convert_async')
                }
                className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3.5 py-2.5 font-medium"
              >
                <option value="move_schedule">Pindah ke Tanggal & Jam Pengganti</option>
                <option value="convert_async">
                  Ganti Jadi Materi/Tugas Mandiri (Online Asinkron)
                </option>
              </select>
              {rescheduleAction === 'move_schedule' && (
                <select
                  value={deliveryMode}
                  onChange={(e) => setDeliveryMode(e.target.value as SesiKuliahItem['deliveryMode'])}
                  className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3.5 py-2.5"
                >
                  <option value="OFFLINE_CAMPUS">Tatap Muka Kampus</option>
                  <option value="ONLINE_SYNC">Online Sinkron (Live)</option>
                  <option value="ONLINE_ASYNC">Online Asinkron (Tuton)</option>
                </select>
              )}
              <textarea
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Alasan pindah jadwal (wajib, mis. tugas luar kota / kendala mendadak)..."
                className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3.5 py-2.5"
              />
            </>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold uppercase text-zinc-500">
                {mode === 'edit' ? 'Jadwal Buka' : 'Mulai Pengganti'}
              </label>
              <input
                type="datetime-local"
                required={mode === 'reschedule'}
                value={unlockAt}
                onChange={(e) => setUnlockAt(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold uppercase text-zinc-500">
                {mode === 'edit' ? 'Jadwal Tutup' : 'Selesai Pengganti'}
              </label>
              <input
                type="datetime-local"
                required={mode === 'reschedule'}
                value={lockAt}
                onChange={(e) => setLockAt(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3 py-2"
              />
            </div>
          </div>

          {mode === 'reschedule' && (
            <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-[#F7F5F0] p-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preservePresent}
                  onChange={(e) => setPreservePresent(e.target.checked)}
                />
                <span>Pertahankan mahasiswa yang sudah berstatus HADIR</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetLateAlpha}
                  onChange={(e) => setResetLateAlpha(e.target.checked)}
                />
                <span>Reset status TERLAMBAT &amp; ALPHA dari jadwal lama</span>
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-zinc-300 px-4 py-2 font-mono font-bold uppercase text-zinc-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#DC171F] px-5 py-2 font-mono font-bold uppercase text-white cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Menyimpan...'
                : mode === 'edit'
                  ? 'Simpan Perubahan'
                  : 'Terapkan Pindah Jadwal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
