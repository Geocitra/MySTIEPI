import { CheckCircle2, CircleDot, Layers } from 'lucide-react';

export type MasterStepKey = 'all' | 'prodi' | 'ta' | 'mk' | 'kelas';

interface AdminMasterStepperBarProps {
  activeStep: MasterStepKey;
  onSelectStep: (step: MasterStepKey) => void;
  prodiCount: number;
  hasActiveTa: boolean;
  taCount: number;
  mkCount: number;
  dosenCount: number;
}

export function AdminMasterStepperBar({
  activeStep,
  onSelectStep,
  prodiCount,
  hasActiveTa,
  taCount,
  mkCount,
  dosenCount,
}: AdminMasterStepperBarProps) {
  const steps = [
    {
      key: 'prodi' as const,
      title: '1. Program Studi',
      sub: `${prodiCount} Prodi`,
      ready: prodiCount > 0,
    },
    {
      key: 'ta' as const,
      title: '2. Tahun Akademik',
      sub: hasActiveTa ? `${taCount} TA (Aktif)` : `${taCount} TA (Belum Aktif)`,
      ready: hasActiveTa,
    },
    {
      key: 'mk' as const,
      title: '3. Mata Kuliah',
      sub: `${mkCount} MK`,
      ready: mkCount > 0,
    },
    {
      key: 'kelas' as const,
      title: '4. Buka Kelas & KRS',
      sub: `${dosenCount} Dosen Siap`,
      ready: prodiCount > 0 && hasActiveTa && mkCount > 0 && dosenCount > 0,
    },
  ];

  return (
    <div data-tour="admin-master-stepper" className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#DC171F]">
          URUTAN SETUP MASTER AKADEMIK (KLIK LANGKAH UNTUK FOKUS)
        </div>
        <button
          type="button"
          onClick={() => onSelectStep('all')}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
            activeStep === 'all'
              ? 'bg-[#18181B] text-white'
              : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
          }`}
        >
          <Layers className="w-3 h-3" /> Tampilkan Semua
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {steps.map((s) => {
          const isSelected = activeStep === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onSelectStep(isSelected ? 'all' : s.key)}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#18181B] text-white border-[#18181B] shadow-xs'
                  : 'bg-[#F7F5F0] text-[#18181B] border-zinc-200 hover:border-[#DC171F]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase">{s.title}</span>
                {s.ready ? (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-emerald-400' : 'text-emerald-700'
                    }`}
                  />
                ) : (
                  <CircleDot
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-amber-300' : 'text-amber-600'
                    }`}
                  />
                )}
              </div>
              <div
                className={`text-[11px] mt-1 font-medium ${
                  isSelected ? 'text-zinc-300' : 'text-zinc-600'
                }`}
              >
                {s.sub}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
