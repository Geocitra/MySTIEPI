import { Lock, Play } from 'lucide-react';
import type { SesiAttendanceRosterResult } from '../../lib/lecturerApi';

interface LecturerAttendanceControlCardProps {
  rosterSesi: SesiAttendanceRosterResult['sesi'] | undefined;
  pinInput: string;
  onChangePinInput: (val: string) => void;
  markAlphaOnClose: boolean;
  onChangeMarkAlphaOnClose: (val: boolean) => void;
  busyAction: string | null;
  onOpenNow: () => void;
  onCloseNow: () => void;
}

export function LecturerAttendanceControlCard({
  rosterSesi,
  pinInput,
  onChangePinInput,
  markAlphaOnClose,
  onChangeMarkAlphaOnClose,
  busyAction,
  onOpenNow,
  onCloseNow,
}: LecturerAttendanceControlCardProps) {
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <h2 className="font-display font-extrabold text-lg uppercase">
        Kontrol Buka/Tutup Presensi
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
            PIN Presensi Opsional (4-10 karakter)
          </label>
          <input
            type="text"
            value={pinInput}
            onChange={(e) => onChangePinInput(e.target.value)}
            placeholder="Kosongkan jika tanpa PIN"
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-mono"
          />
        </div>
        <div className="flex items-end">
          <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer pb-2">
            <input
              type="checkbox"
              checked={markAlphaOnClose}
              onChange={(e) => onChangeMarkAlphaOnClose(e.target.checked)}
            />
            <span>Otomatis tandai Alpha yang belum absen saat tutup</span>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={onOpenNow}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold uppercase hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" /> Buka Presensi Sekarang
        </button>
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={onCloseNow}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-red-600 text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer disabled:opacity-50"
        >
          <Lock className="w-3.5 h-3.5" /> {busyAction === 'close' ? 'Menutup...' : 'Tutup Presensi'}
        </button>
      </div>

      {rosterSesi && (
        <div className="text-[11px] font-mono text-zinc-500 pt-1">
          Jadwal saat ini:{' '}
          {rosterSesi.unlockAt
            ? new Date(rosterSesi.unlockAt).toLocaleString('id-ID')
            : 'Belum diatur'}{' '}
          {rosterSesi.lockAt
            ? `s/d ${new Date(rosterSesi.lockAt).toLocaleString('id-ID')}`
            : '• Terbuka'}
          {rosterSesi.attendancePin ? ` • PIN Aktif: ${rosterSesi.attendancePin}` : ''}
        </div>
      )}
    </div>
  );
}
