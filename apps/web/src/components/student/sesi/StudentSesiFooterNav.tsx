import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { SesiKuliahItem } from '../../../lib/studentApi';

interface StudentSesiFooterNavProps {
  sesiList: SesiKuliahItem[];
  activeSesiId: string;
  onSelectSesi: (sesi: SesiKuliahItem) => void;
}

export function StudentSesiFooterNav({
  sesiList,
  activeSesiId,
  onSelectSesi,
}: StudentSesiFooterNavProps) {
  if (sesiList.length <= 1) return null;
  const currentIndex = sesiList.findIndex((s) => s.id === activeSesiId);
  if (currentIndex < 0) return null;
  const prevSesi = currentIndex > 0 ? sesiList[currentIndex - 1] : null;
  const nextSesi = currentIndex < sesiList.length - 1 ? sesiList[currentIndex + 1] : null;

  const formatLabel = (s: SesiKuliahItem) =>
    s.pertemuanKe === 0 ? 'Pendahuluan' : `Sesi ${s.pertemuanKe}`;

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <button
        type="button"
        disabled={!prevSesi}
        aria-label={prevSesi ? `Sebelumnya: ${formatLabel(prevSesi)}` : 'Awal sesi'}
        onClick={() => prevSesi && onSelectSesi(prevSesi)}
        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-zinc-300 bg-[#F7F5F0] font-mono text-[11px] font-bold uppercase text-[#18181B] hover:bg-zinc-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        {prevSesi ? formatLabel(prevSesi) : 'Awal'}
      </button>

      <select
        aria-label="Lompat ke pertemuan"
        value={activeSesiId}
        onChange={(e) => {
          const found = sesiList.find((s) => s.id === e.target.value);
          if (found) onSelectSesi(found);
        }}
        className="px-3.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-medium max-w-xs"
      >
        {sesiList.map((s) => (
          <option key={s.id} value={s.id}>
            {formatLabel(s)} — {s.judul}
          </option>
        ))}
      </select>

      <button
        type="button"
        disabled={!nextSesi}
        aria-label={nextSesi ? `Berikutnya: ${formatLabel(nextSesi)}` : 'Akhir sesi'}
        onClick={() => nextSesi && onSelectSesi(nextSesi)}
        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-zinc-300 bg-[#F7F5F0] font-mono text-[11px] font-bold uppercase text-[#18181B] hover:bg-zinc-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        {nextSesi ? formatLabel(nextSesi) : 'Akhir'}
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
