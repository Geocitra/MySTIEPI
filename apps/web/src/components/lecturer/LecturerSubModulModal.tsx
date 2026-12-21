import { CreateSubModulSchema } from '@mystiepi/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { lecturerApi } from '../../lib/lecturerApi';
import type { SubModulSesiItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { PortalModal } from '../ui/PortalModal';

interface LecturerSubModulModalProps {
  open: boolean;
  sesiId: string;
  editingSubModul: SubModulSesiItem | null;
  nextUrutan: number;
  onClose: () => void;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
  onSaved: () => Promise<void>;
}

export function LecturerSubModulModal({
  open,
  sesiId,
  editingSubModul,
  nextUrutan,
  onClose,
  onError,
  onNotice,
  onSaved,
}: LecturerSubModulModalProps) {
  const [judul, setJudul] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [urutan, setUrutan] = useState(nextUrutan);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingSubModul) {
      setJudul(editingSubModul.judul);
      setDeskripsi(editingSubModul.deskripsi ?? '');
      setUrutan(editingSubModul.urutan);
    } else {
      setJudul('');
      setDeskripsi('');
      setUrutan(nextUrutan);
    }
  }, [open, editingSubModul, nextUrutan]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateSubModulSchema, {
      judul,
      deskripsi: deskripsi.trim() ? deskripsi.trim() : null,
      urutan,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    setSaving(true);
    try {
      if (editingSubModul) {
        await lecturerApi.updateSubModul(editingSubModul.id, parsed.data);
        onNotice('Sub-modul berhasil diperbarui.');
      } else {
        await lecturerApi.createSubModul(sesiId, parsed.data);
        onNotice('Sub-modul baru ditambahkan ke pertemuan ini.');
      }
      onClose();
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan sub-modul');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalModal
      open={open}
      onClose={onClose}
      title={editingSubModul ? 'Edit Sub-Modul Materi' : 'Buat Sub-Modul Materi'}
      subtitle="Pengelompokan Topik & Multi-File"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-3">
            <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
              Judul Sub-Modul
            </label>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Cth. Ekonomi Keuangan Negara"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
              Urutan
            </label>
            <input
              type="number"
              min={0}
              max={999}
              value={urutan}
              onChange={(e) => setUrutan(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
            Penjelasan Singkat Sub-Modul (Opsional)
          </label>
          <textarea
            rows={2}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="1–2 kalimat ringkas tentang apa yang dibahas di sub-modul ini..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : editingSubModul ? 'Simpan Perubahan' : 'Simpan Sub-Modul'}
          </button>
        </div>
      </form>
    </PortalModal>
  );
}
