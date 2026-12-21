import { FileText, Layers, Link2, Lock, Video } from 'lucide-react';
import type { SesiKuliahItem } from '../../../lib/studentApi';
import { formatBahanAjarType } from '../../../lib/uiLabels';

interface StudentSubModulListProps {
  sesi: SesiKuliahItem;
  accessedSet: Set<string>;
  materialsLocked: boolean;
  onOpenMaterial: (bahanId: string, fileUrl: string, judul: string) => Promise<void>;
}

export function StudentSubModulList({
  sesi,
  accessedSet,
  materialsLocked,
  onOpenMaterial,
}: StudentSubModulListProps) {
  const subModuls = sesi.subModuls ?? [];
  const allMaterials = sesi.bahanAjars ?? [];
  const ungrouped = allMaterials.filter((b) => !b.subModulId);

  if (subModuls.length === 0 && allMaterials.length === 0) {
    return <p className="text-zinc-500 text-[11px]">Belum ada modul khusus pada sesi ini.</p>;
  }

  const renderItem = (b: { id: string; judul: string; tipe: string; fileUrl: string }) => {
    const isRead = accessedSet.has(b.id);
    const Icon = b.tipe === 'video' ? Video : b.tipe === 'link' ? Link2 : FileText;
    return (
      <button
        key={b.id}
        type="button"
        disabled={materialsLocked}
        onClick={() => void onOpenMaterial(b.id, b.fileUrl, b.judul)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-zinc-200 hover:border-[#DC171F] disabled:opacity-60 disabled:cursor-not-allowed text-left cursor-pointer"
      >
        <div className="min-w-0 flex items-center gap-2">
          {materialsLocked ? (
            <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          ) : (
            <Icon className="w-3.5 h-3.5 text-[#DC171F] shrink-0" />
          )}
          <span className="font-medium truncate">{b.judul}</span>
          <span className="hidden sm:inline-block font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#F7F5F0] text-zinc-600 shrink-0">
            {formatBahanAjarType(b.tipe)}
          </span>
        </div>
        <span
          className={`font-mono text-[10px] font-bold uppercase shrink-0 ${
            materialsLocked ? 'text-zinc-400' : isRead ? 'text-emerald-700' : 'text-zinc-500'
          }`}
        >
          {materialsLocked ? 'Terkunci' : isRead ? 'Sudah Dibaca ✓' : 'Buka'}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-2.5">
      {materialsLocked && (
        <p className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-800">
          Catat presensi sesi ini terlebih dahulu untuk membuka akses sub-modul dan bahan ajar.
        </p>
      )}
      {subModuls.map((sm, idx) => (
        <div
          key={sm.id}
          className="rounded-xl border border-zinc-200 bg-white/80 p-3 space-y-2"
        >
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#DC171F]">
              <Layers className="w-3 h-3" /> Sub-Modul {idx + 1}
            </div>
            <div className="font-bold text-xs text-[#18181B]">{sm.judul}</div>
            {sm.deskripsi && <p className="text-[11px] text-zinc-600">{sm.deskripsi}</p>}
          </div>
          {sm.bahanAjars.length === 0 ? (
            <p className="text-[11px] text-zinc-400 italic">Belum ada lampiran pada sub-modul ini.</p>
          ) : (
            <div className="space-y-1.5">{sm.bahanAjars.map(renderItem)}</div>
          )}
        </div>
      ))}

      {ungrouped.length > 0 && (
        <div className="space-y-1.5">
          {subModuls.length > 0 && (
            <div className="font-mono text-[10px] font-bold uppercase text-zinc-500 pt-1">
              Materi Tambahan Sesi ({ungrouped.length})
            </div>
          )}
          {ungrouped.map(renderItem)}
        </div>
      )}
    </div>
  );
}
