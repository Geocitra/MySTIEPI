import { Save } from 'lucide-react';
import type { FormEvent } from 'react';

interface LecturerBapFormCardProps {
  bapSummary: string;
  onChangeBapSummary: (value: string) => void;
  bapRecordedAt: string | null | undefined;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
}

export function LecturerBapFormCard({
  bapSummary,
  onChangeBapSummary,
  bapRecordedAt,
  saving,
  onSubmit,
}: LecturerBapFormCardProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-extrabold text-lg uppercase">
          Berita Acara Perkuliahan (BAP) — Bukti Mengajar Dosen
        </h2>
        {bapRecordedAt && (
          <span className="font-mono text-[11px] text-emerald-700 font-bold">
            Tersimpan: {new Date(bapRecordedAt).toLocaleString('id-ID')}
          </span>
        )}
      </div>
      <textarea
        required
        rows={3}
        value={bapSummary}
        onChange={(e) => onChangeBapSummary(e.target.value)}
        placeholder="Catat ringkasan materi yang disampaikan, metode perkuliahan, dan catatan evaluasi kelas (min. 10 karakter)..."
        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
      />
      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
      >
        <Save className="w-3.5 h-3.5" /> {saving ? 'Menyimpan...' : 'Simpan BAP Mengajar'}
      </button>
    </form>
  );
}
