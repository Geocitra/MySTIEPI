import { CreateBahanAjarSchema } from '@mystiepi/shared';
import { FileUp, Link2, Video } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { lecturerApi } from '../../lib/lecturerApi';
import type { SesiKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { PortalModal } from '../ui/PortalModal';

interface LecturerUploadBahanModalProps {
  open: boolean;
  mataKuliahId: string;
  sesiList: SesiKuliahItem[];
  defaultSesiId: string;
  defaultSubModulId: string;
  onClose: () => void;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
  onSaved: () => Promise<void>;
}

export function LecturerUploadBahanModal({
  open,
  mataKuliahId,
  sesiList,
  defaultSesiId,
  defaultSubModulId,
  onClose,
  onError,
  onNotice,
  onSaved,
}: LecturerUploadBahanModalProps) {
  const [bahanSesiId, setBahanSesiId] = useState(defaultSesiId);
  const [subModulId, setSubModulId] = useState(defaultSubModulId);
  const [bahanJudul, setBahanJudul] = useState('');
  const [bahanTipe, setBahanTipe] = useState<'pdf' | 'video' | 'slide' | 'link'>('pdf');
  const [videoSourceMode, setVideoSourceMode] = useState<'embed' | 'upload'>('embed');
  const [bahanFileUrl, setBahanFileUrl] = useState('');
  const [bahanIsLibraryMaster, setBahanIsLibraryMaster] = useState(false);
  const [uploadingBahan, setUploadingBahan] = useState(false);
  const [savingBahan, setSavingBahan] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBahanSesiId(defaultSesiId);
    setSubModulId(defaultSubModulId);
  }, [open, defaultSesiId, defaultSubModulId]);

  const activeSesi = sesiList.find((s) => s.id === bahanSesiId);
  const subModuls = activeSesi?.subModuls ?? [];

  const handleUploadFile = async (file: File | undefined) => {
    if (!file) return;
    if (bahanTipe === 'video' && file.size > 75 * 1024 * 1024) {
      onError('Ukuran file video maksimal 75 MB.');
      return;
    }
    setUploadingBahan(true);
    onError(null);
    try {
      const res = await lecturerApi.uploadBahanAjarFile(file);
      setBahanFileUrl(res.data.file_url);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengunggah bahan ajar');
    } finally {
      setUploadingBahan(false);
    }
  };

  const handleCreateBahan = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateBahanAjarSchema, {
      mata_kuliah_id: mataKuliahId,
      ...(bahanSesiId ? { sesi_id: bahanSesiId } : {}),
      ...(bahanSesiId && subModulId ? { sub_modul_id: subModulId } : {}),
      judul: bahanJudul,
      tipe: bahanTipe,
      file_url: bahanFileUrl,
      is_library_master: bahanIsLibraryMaster || !bahanSesiId,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    setSavingBahan(true);
    try {
      await lecturerApi.createBahanAjar(parsed.data);
      onNotice('Bahan ajar berhasil ditambahkan & tersedia untuk mahasiswa.');
      setBahanJudul('');
      setBahanFileUrl('');
      setBahanIsLibraryMaster(false);
      onClose();
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan bahan ajar');
    } finally {
      setSavingBahan(false);
    }
  };

  return (
    <PortalModal
      open={open}
      onClose={onClose}
      title="Unggah Bahan Ajar"
      subtitle="Materi Pembelajaran & Video"
    >
      <form onSubmit={handleCreateBahan} className="space-y-3">
        <select
          aria-label="Pilih Sesi Perkuliahan"
          value={bahanSesiId}
          onChange={(e) => {
            setBahanSesiId(e.target.value);
            setSubModulId('');
          }}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        >
          <option value="">Semua Kelas / Ruang Baca Virtual (Umum)</option>
          {sesiList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.pertemuanKe === 0 ? 'Pendahuluan (Sesi 0)' : `Sesi ${s.pertemuanKe}`} — {s.judul}
            </option>
          ))}
        </select>

        {bahanSesiId && subModuls.length > 0 && (
          <select
            aria-label="Pilih Sub-Modul Sesi"
            value={subModulId}
            onChange={(e) => setSubModulId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="">Tanpa Sub-Modul (Langsung di Sesi)</option>
            {subModuls.map((sm) => (
              <option key={sm.id} value={sm.id}>
                Sub-Modul: {sm.judul}
              </option>
            ))}
          </select>
        )}

        <input
          type="text"
          required
          value={bahanJudul}
          onChange={(e) => setBahanJudul(e.target.value)}
          placeholder="Judul modul / slide / video pembelajaran..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />

        <select
          aria-label="Tipe Bahan Ajar"
          value={bahanTipe}
          onChange={(e) => {
            setBahanTipe(e.target.value as 'pdf' | 'video' | 'slide' | 'link');
            setBahanFileUrl('');
          }}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        >
          <option value="pdf">PDF</option>
          <option value="slide">Slide Presentasi</option>
          <option value="video">Video Pembelajaran</option>
          <option value="link">Tautan Referensi</option>
        </select>

        {bahanTipe === 'video' && (
          <div className="space-y-2 rounded-xl border border-zinc-200 bg-[#F7F5F0] p-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setVideoSourceMode('embed');
                  setBahanFileUrl('');
                }}
                className={`flex-1 rounded-lg px-3 py-1.5 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  videoSourceMode === 'embed'
                    ? 'bg-[#18181B] text-white'
                    : 'bg-white text-zinc-700 border border-zinc-300'
                }`}
              >
                URL Embed (YouTube / GDrive)
              </button>
              <button
                type="button"
                onClick={() => {
                  setVideoSourceMode('upload');
                  setBahanFileUrl('');
                }}
                className={`flex-1 rounded-lg px-3 py-1.5 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  videoSourceMode === 'upload'
                    ? 'bg-[#18181B] text-white'
                    : 'bg-white text-zinc-700 border border-zinc-300'
                }`}
              >
                Upload Video Lokal (≤ 75 MB)
              </button>
            </div>

            {videoSourceMode === 'embed' ? (
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 shrink-0 text-[#DC171F]" />
                <input
                  type="url"
                  required
                  value={bahanFileUrl}
                  onChange={(e) => setBahanFileUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... atau https://drive.google.com/..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            ) : (
              <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-dashed border-zinc-400 cursor-pointer text-xs">
                <span className="truncate">
                  {uploadingBahan
                    ? 'Mengunggah video...'
                    : bahanFileUrl || 'Pilih file video (.mp4 / .webm, maks 75 MB)'}
                </span>
                <FileUp className="w-4 h-4 shrink-0" />
                <input
                  type="file"
                  accept="video/mp4,video/webm,.mp4,.webm"
                  className="hidden"
                  onChange={(e) => void handleUploadFile(e.target.files?.[0])}
                />
              </label>
            )}
          </div>
        )}

        {bahanTipe === 'link' && (
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 shrink-0 text-zinc-500" />
            <input
              type="url"
              required
              value={bahanFileUrl}
              onChange={(e) => setBahanFileUrl(e.target.value)}
              placeholder="https://referensi-akademik..."
              className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3.5 py-2.5 text-xs"
            />
          </div>
        )}

        {(bahanTipe === 'pdf' || bahanTipe === 'slide') && (
          <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-dashed border-zinc-400 cursor-pointer text-xs">
            <span className="truncate">
              {uploadingBahan
                ? 'Mengunggah...'
                : bahanFileUrl || 'Pilih berkas bahan ajar (PDF/Slide)'}
            </span>
            <FileUp className="w-4 h-4 shrink-0" />
            <input
              type="file"
              accept=".pdf,.ppt,.pptx"
              className="hidden"
              onChange={(e) => void handleUploadFile(e.target.files?.[0])}
            />
          </label>
        )}

        <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
          <input
            type="checkbox"
            checked={bahanIsLibraryMaster || !bahanSesiId}
            onChange={(e) => setBahanIsLibraryMaster(e.target.checked)}
          />
          <span>Tampilkan juga sebagai Master Ruang Baca Virtual (RBV)</span>
        </label>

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
            disabled={uploadingBahan || savingBahan}
            className="px-5 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            {savingBahan ? 'Menyimpan...' : 'Simpan Bahan Ajar'}
          </button>
        </div>
      </form>
    </PortalModal>
  );
}
