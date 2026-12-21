import { BookOpen, Edit3, FolderPlus, Layers, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { lecturerApi } from '../../lib/lecturerApi';
import {
  studentApi,
  type BahanAjarItem,
  type SesiKuliahItem,
  type SubModulSesiItem,
} from '../../lib/studentApi';
import { LecturerSubModulModal } from './LecturerSubModulModal';
import { LecturerUploadBahanModal } from './LecturerUploadBahanModal';

interface LecturerBahanAjarCardProps {
  mataKuliahId: string;
  sesiList: SesiKuliahItem[];
  defaultSesiId?: string;
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function LecturerBahanAjarCard({
  mataKuliahId,
  sesiList,
  defaultSesiId = '',
  onRefresh,
  onError,
  onNotice,
}: LecturerBahanAjarCardProps) {
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [targetSubModulId, setTargetSubModulId] = useState('');
  const [subModulModalOpen, setSubModulModalOpen] = useState(false);
  const [editingSubModul, setEditingSubModul] = useState<SubModulSesiItem | null>(null);
  const [rbvMaterials, setRbvMaterials] = useState<BahanAjarItem[]>([]);
  const [showRbvDrawer, setShowRbvDrawer] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editJudul, setEditJudul] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);
  const [deletingSubId, setDeletingSubId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    studentApi
      .listRbv()
      .then((res) => {
        if (!active || !Array.isArray(res.data)) return;
        setRbvMaterials(res.data.filter((b) => b.mataKuliah?.id === mataKuliahId));
      })
      .catch((err) => {
        if (active) {
          onError(err instanceof Error ? err.message : 'Gagal memuat daftar bahan ajar RBV');
        }
      });
    return () => {
      active = false;
    };
  }, [mataKuliahId, sesiList, onError]);

  const activeSesi = defaultSesiId ? sesiList.find((s) => s.id === defaultSesiId) : undefined;
  const subModuls = activeSesi?.subModuls ?? [];
  const sesiMaterials = activeSesi?.bahanAjars ?? [];
  const ungroupedMaterials = sesiMaterials.filter((m) => !m.subModulId);

  const handleSaveEdit = async (bahanId: string) => {
    if (editJudul.trim().length < 3) {
      onError('Judul bahan ajar minimal 3 karakter.');
      return;
    }
    onError(null);
    try {
      await lecturerApi.updateBahanAjar(bahanId, { judul: editJudul.trim() });
      setEditingId(null);
      onNotice('Judul bahan ajar diperbarui.');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memperbarui bahan ajar');
    }
  };

  const handleDeleteBahan = async (bahanId: string) => {
    onError(null);
    setDeletingId(bahanId);
    try {
      await lecturerApi.deleteBahanAjar(bahanId);
      onNotice('Bahan ajar dihapus.');
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus bahan ajar');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteSubModul = async (subModulId: string) => {
    onError(null);
    setDeletingSubId(subModulId);
    try {
      await lecturerApi.deleteSubModul(subModulId);
      onNotice('Sub-modul dihapus (file di dalamnya tetap aman sebagai materi sesi).');
      setConfirmDeleteSubId(null);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus sub-modul');
    } finally {
      setDeletingSubId(null);
    }
  };

  const renderMaterialRow = (m: { id: string; judul: string; tipe: string }) => (
    <div
      key={m.id}
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-[#F7F5F0] px-3 py-2 text-xs"
    >
      <div className="min-w-0 flex-1">
        {editingId === m.id ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={editJudul}
              onChange={(e) => setEditJudul(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs"
            />
            <button
              type="button"
              onClick={() => void handleSaveEdit(m.id)}
              className="rounded-lg bg-[#18181B] px-2.5 py-1 font-mono text-[10px] font-bold text-white cursor-pointer"
            >
              Simpan
            </button>
          </div>
        ) : (
          <div>
            <span className="font-mono text-[10px] font-bold text-[#DC171F] uppercase mr-1.5">
              [{m.tipe}]
            </span>
            <span className="font-medium text-[#18181B]">{m.judul}</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            setEditingId(editingId === m.id ? null : m.id);
            setEditJudul(m.judul);
          }}
          aria-label={`Edit bahan ajar ${m.judul}`}
          className="rounded-lg border border-zinc-200 bg-white p-1 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
        >
          <Edit3 className="h-3.5 w-3.5" />
        </button>
        {confirmDeleteId === m.id ? (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={deletingId === m.id}
              onClick={() => void handleDeleteBahan(m.id)}
              className="rounded-lg bg-red-600 px-2 py-1 font-mono text-[10px] font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {deletingId === m.id ? '...' : 'Yakin?'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="rounded-lg border border-zinc-300 bg-white px-2 py-1 font-mono text-[10px] font-bold text-zinc-600 cursor-pointer"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDeleteId(m.id)}
            aria-label={`Hapus bahan ajar ${m.judul}`}
            className="rounded-lg border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#DC171F]" />
            <div>
              <h2 className="font-display font-extrabold text-lg uppercase">
                {activeSesi
                  ? `Sub-Modul & Bahan Ajar Sesi ${activeSesi.pertemuanKe} (${sesiMaterials.length} File)`
                  : `Bahan Ajar & Modul (${rbvMaterials.length})`}
              </h2>
              <p className="text-xs text-zinc-500">
                Kelompokkan PDF, slide, video, atau tautan dalam sub-modul terstruktur khusus sesi ini.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeSesi && (
              <button
                type="button"
                onClick={() => {
                  setEditingSubModul(null);
                  setSubModulModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" /> Buat Sub-Modul
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTargetSubModulId('');
                setUploadModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Unggah Bahan Ajar
            </button>
          </div>
        </div>

        {activeSesi ? (
          <div className="space-y-3">
            {subModuls.map((sm, idx) => (
              <div
                key={sm.id}
                className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                      <Layers className="w-3.5 h-3.5" /> Sub-Modul {idx + 1}
                    </div>
                    <h4 className="font-display font-bold text-sm uppercase text-[#18181B]">
                      {sm.judul}
                    </h4>
                    {sm.deskripsi && <p className="text-xs text-zinc-600">{sm.deskripsi}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setTargetSubModulId(sm.id);
                        setUploadModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-1 font-mono text-[10px] font-bold uppercase text-white hover:bg-zinc-800 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Tambah File / Video
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubModul(sm);
                        setSubModulModalOpen(true);
                      }}
                      aria-label={`Edit sub-modul ${sm.judul}`}
                      className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteSubId === sm.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingSubId === sm.id}
                          onClick={() => void handleDeleteSubModul(sm.id)}
                          className="rounded-lg bg-red-600 px-2 py-1 font-mono text-[10px] font-bold text-white cursor-pointer"
                        >
                          {deletingSubId === sm.id ? '...' : 'Yakin?'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSubId(null)}
                          className="rounded-lg border border-zinc-300 bg-white px-2 py-1 font-mono text-[10px] font-bold text-zinc-600 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSubId(sm.id)}
                        aria-label={`Hapus sub-modul ${sm.judul}`}
                        className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {sm.bahanAjars.length === 0 ? (
                  <p className="text-[11px] text-zinc-500 italic">
                    Belum ada file/video di sub-modul ini. Klik <strong>Tambah File / Video</strong>.
                  </p>
                ) : (
                  <div className="space-y-1.5">{sm.bahanAjars.map(renderMaterialRow)}</div>
                )}
              </div>
            ))}

            {ungroupedMaterials.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                  Materi Langsung di Sesi ({ungroupedMaterials.length})
                </div>
                {ungroupedMaterials.map(renderMaterialRow)}
              </div>
            )}

            {subModuls.length === 0 && ungroupedMaterials.length === 0 && (
              <div className="p-4 rounded-xl bg-[#F7F5F0] text-center text-xs text-zinc-500">
                Belum ada sub-modul atau bahan ajar di pertemuan ini.
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-zinc-500">
            Pilih atau buat pertemuan terlebih dahulu, atau unggah materi umum RBV.
          </p>
        )}

        {rbvMaterials.length > 0 && (
          <div className="pt-2 border-t border-zinc-200">
            <button
              type="button"
              onClick={() => setShowRbvDrawer((prev) => !prev)}
              className="font-mono text-[11px] font-bold uppercase text-zinc-600 hover:text-[#18181B] cursor-pointer"
            >
              {showRbvDrawer
                ? `▾ Sembunyikan Materi Umum / RBV (${rbvMaterials.length})`
                : `▸ Lihat Materi Umum / RBV Lintas Sesi (${rbvMaterials.length})`}
            </button>
            {showRbvDrawer && (
              <div className="mt-2 space-y-1.5">{rbvMaterials.map(renderMaterialRow)}</div>
            )}
          </div>
        )}
      </div>

      <LecturerUploadBahanModal
        open={uploadModalOpen}
        mataKuliahId={mataKuliahId}
        sesiList={sesiList}
        defaultSesiId={defaultSesiId}
        defaultSubModulId={targetSubModulId}
        onClose={() => setUploadModalOpen(false)}
        onError={onError}
        onNotice={onNotice}
        onSaved={onRefresh}
      />

      {activeSesi && (
        <LecturerSubModulModal
          open={subModulModalOpen}
          sesiId={activeSesi.id}
          editingSubModul={editingSubModul}
          nextUrutan={subModuls.length}
          onClose={() => setSubModulModalOpen(false)}
          onError={onError}
          onNotice={onNotice}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}
