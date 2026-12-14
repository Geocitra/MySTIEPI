import { Lock } from 'lucide-react';

interface SessionGateBannerProps {
  reason: string | null;
  onGoToPendahuluan?: () => void;
}

export function SessionGateBanner({ reason, onGoToPendahuluan }: SessionGateBannerProps) {
  if (!reason) return null;

  const isTataTertib = reason === 'TATA_TERTIB_REQUIRED';

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
      <div className="flex items-start gap-2">
        <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <div className="font-mono text-[11px] font-bold uppercase">
            {isTataTertib
              ? 'Materi & Forum Terkunci — Persetujuan Tata Tertib Diperlukan'
              : 'Materi & Forum Terkunci — Catat Kehadiran Sesi Dahulu'}
          </div>
          <p className="text-amber-800 mt-0.5">
            {isTataTertib
              ? 'Buka tab Pendahuluan dan klik persetujuan Tata Tertib Tuton untuk membuka seluruh sesi.'
              : 'Klik tombol Catat Kehadiran di atas agar materi inisiasi dan forum diskusi sesi ini terbuka.'}
          </p>
        </div>
      </div>

      {isTataTertib && onGoToPendahuluan && (
        <button
          type="button"
          onClick={onGoToPendahuluan}
          className="px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase hover:bg-zinc-800 cursor-pointer"
        >
          Buka Pendahuluan →
        </button>
      )}
    </div>
  );
}
