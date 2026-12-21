import { Plus, Sparkles } from 'lucide-react';
import type { SesiKuliahItem } from '../../lib/studentApi';

interface LecturerSessionStepperProps {
  sesiList: SesiKuliahItem[];
  selectedSesiId: string;
  initializingTuton: boolean;
  onSelectSesi: (sesiId: string) => void;
  onOpenCreateSesi: () => void;
  onInitTutonTemplate: () => void;
}

export function LecturerSessionStepper({
  sesiList,
  selectedSesiId,
  initializingTuton,
  onSelectSesi,
  onOpenCreateSesi,
  onInitTutonTemplate,
}: LecturerSessionStepperProps) {
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-lg uppercase text-[#18181B]">
            Alur Pertemuan Kuliah ({sesiList.length} Sesi)
          </h2>
          <p className="text-xs text-zinc-500">
            Pilih pertemuan di bawah untuk mengelola materi, presensi, Zoom/Live, tugas, quiz, dan BAP sesi tersebut.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={initializingTuton}
            onClick={onInitTutonTemplate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-50 border border-amber-300 text-amber-900 font-mono text-[11px] font-bold uppercase hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            {initializingTuton ? 'Memproses...' : 'Inisialisasi Template Tuton (0–8)'}
          </button>
          <button
            type="button"
            onClick={onOpenCreateSesi}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Pertemuan
          </button>
        </div>
      </div>

      {sesiList.length === 0 ? (
        <div className="p-4 rounded-xl bg-[#F7F5F0] border border-dashed border-zinc-300 text-xs text-zinc-600 text-center">
          Belum ada pertemuan. Klik <strong>Inisialisasi Template Tuton (0–8)</strong> untuk membuat Sesi 0–8 otomatis, atau klik <strong>Tambah Pertemuan</strong>.
        </div>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sesiList.map((s) => {
            const active = s.id === selectedSesiId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSesi(s.id)}
                className={`shrink-0 text-left px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer min-w-[140px] max-w-[200px] ${
                  active
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-[#F7F5F0] text-[#18181B] border-zinc-200 hover:border-zinc-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`font-mono text-[10px] font-bold uppercase ${
                      active ? 'text-amber-300' : 'text-[#DC171F]'
                    }`}
                  >
                    {s.pertemuanKe === 0 ? 'Sesi 0' : `Sesi ${s.pertemuanKe}`}
                  </span>
                  {s.isRescheduled && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 font-mono text-[9px] font-bold uppercase">
                      Pindah
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold truncate mt-0.5">{s.judul}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
