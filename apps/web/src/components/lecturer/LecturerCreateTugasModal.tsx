import { CreateTugasSchema } from '@mystiepi/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { lecturerApi } from '../../lib/lecturerApi';
import type { SesiKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { PortalModal } from '../ui/PortalModal';

interface LecturerCreateTugasModalProps {
  open: boolean;
  kelasId: string;
  sesiList: SesiKuliahItem[];
  defaultSesiId?: string;
  onClose: () => void;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
  onCreated: () => Promise<void>;
}

export function LecturerCreateTugasModal({
  open,
  kelasId,
  sesiList,
  defaultSesiId = '',
  onClose,
  onError,
  onNotice,
  onCreated,
}: LecturerCreateTugasModalProps) {
  const [tugasSesiId, setTugasSesiId] = useState(defaultSesiId);

  useEffect(() => {
    if (open) setTugasSesiId(defaultSesiId);
  }, [open, defaultSesiId]);
  const [tugasJudul, setTugasJudul] = useState('');
  const [tugasInstruksi, setTugasInstruksi] = useState('');
  const [tugasDeadline, setTugasDeadline] = useState('');
  const [tugasAllowLate, setTugasAllowLate] = useState(false);
  const [tugasHardCutoff, setTugasHardCutoff] = useState('');
  const [tugasAttachmentFile, setTugasAttachmentFile] = useState<File | null>(null);
  const [tugasUploading, setTugasUploading] = useState(false);

  const handleCreateTugas = async (e: FormEvent) => {
    e.preventDefault();
    onError(null);
    onNotice(null);

    let lampiranUrl: string | undefined;
    if (tugasAttachmentFile) {
      setTugasUploading(true);
      try {
        const uploaded = await lecturerApi.uploadTugasAttachment(tugasAttachmentFile);
        lampiranUrl = uploaded.data.file_url;
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Gagal mengunggah lampiran tugas');
        setTugasUploading(false);
        return;
      }
      setTugasUploading(false);
    }

    const parsed = validateWithSchema(CreateTugasSchema, {
      ...(tugasSesiId ? { sesi_id: tugasSesiId } : {}),
      judul: tugasJudul,
      instruksi: tugasInstruksi,
      lampiran_url: lampiranUrl,
      deadline_at: tugasDeadline,
      allow_late: tugasAllowLate,
      hard_cutoff_at: tugasAllowLate && tugasHardCutoff ? tugasHardCutoff : undefined,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }

    setTugasUploading(true);
    try {
      await lecturerApi.createTugas(kelasId, parsed.data);
      onNotice('Tugas baru berhasil dipublikasikan.');
      setTugasSesiId('');
      setTugasJudul('');
      setTugasInstruksi('');
      setTugasDeadline('');
      setTugasAllowLate(false);
      setTugasHardCutoff('');
      setTugasAttachmentFile(null);
      onClose();
      await onCreated();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat tugas');
    } finally {
      setTugasUploading(false);
    }
  };

  return (
    <PortalModal
      open={open}
      onClose={onClose}
      title="Buat Tugas Baru"
      subtitle="Penugasan Kelas"
    >
      <form onSubmit={handleCreateTugas} className="space-y-3">
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
            Tautkan ke Pertemuan (Opsional)
          </label>
          <select
            value={tugasSesiId}
            onChange={(e) => setTugasSesiId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="">Tugas Umum Kelas (Tanpa Sesi)</option>
            {sesiList.map((s) => (
              <option key={s.id} value={s.id}>
                Pertemuan {s.pertemuanKe}: {s.judul}
              </option>
            ))}
          </select>
        </div>
        <input
          type="text"
          required
          value={tugasJudul}
          onChange={(e) => setTugasJudul(e.target.value)}
          placeholder="Judul tugas..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <textarea
          required
          rows={3}
          value={tugasInstruksi}
          onChange={(e) => setTugasInstruksi(e.target.value)}
          placeholder="Instruksi pengerjaan..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
            Lampiran Soal / Modul Tugas (Opsional)
          </label>
          <input
            type="file"
            onChange={(e) => setTugasAttachmentFile(e.target.files?.[0] ?? null)}
            className="w-full text-xs text-zinc-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-zinc-200 file:text-xs file:font-bold"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
            Batas Waktu Utama
          </label>
          <input
            type="datetime-local"
            required
            value={tugasDeadline}
            onChange={(e) => setTugasDeadline(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
          <input
            type="checkbox"
            checked={tugasAllowLate}
            onChange={(e) => setTugasAllowLate(e.target.checked)}
            className="rounded border-zinc-300"
          />
          Izinkan pengumpulan terlambat
        </label>
        {tugasAllowLate && (
          <div>
            <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
              Batas Akhir Terlambat (Opsional)
            </label>
            <input
              type="datetime-local"
              value={tugasHardCutoff}
              onChange={(e) => setTugasHardCutoff(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>
        )}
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
            disabled={tugasUploading}
            className="px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            {tugasUploading ? 'Menyimpan...' : 'Publikasikan Tugas'}
          </button>
        </div>
      </form>
    </PortalModal>
  );
}
