import { CreateBahanAjarSchema, CreateSesiKuliahSchema } from '@mystiepi/shared';
import { BookOpen, FileUp } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { lecturerApi } from '../../../lib/lecturerApi';
import { validateWithSchema } from '../../../lib/validation';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerMaterialsSection() {
  const { kelasId, kelas, sesiList, refreshBaseData, setError, setNotice } =
    useLecturerClassContext();

  const [pertemuanKe, setPertemuanKe] = useState(sesiList.length + 1);
  const [sesiJudul, setSesiJudul] = useState('');
  const [sesiMode, setSesiMode] = useState<'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS'>(
    'ONLINE_ASYNC'
  );
  const [sesiUnlockAt, setSesiUnlockAt] = useState('');
  const [sesiLockAt, setSesiLockAt] = useState('');

  const [bahanJudul, setBahanJudul] = useState('');
  const [bahanTipe, setBahanTipe] = useState<'pdf' | 'video' | 'slide' | 'link'>('pdf');
  const [bahanFileUrl, setBahanFileUrl] = useState('');
  const [uploadingBahan, setUploadingBahan] = useState(false);

  const handleCreateSesi = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateSesiKuliahSchema, {
      pertemuan_ke: pertemuanKe,
      judul: sesiJudul,
      delivery_mode: sesiMode,
      ...(sesiUnlockAt ? { unlock_at: new Date(sesiUnlockAt).toISOString() } : {}),
      ...(sesiLockAt ? { lock_at: new Date(sesiLockAt).toISOString() } : {}),
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    try {
      await lecturerApi.createSesi(kelasId, parsed.data);
      setNotice('Pertemuan kuliah berhasil ditambahkan.');
      setSesiJudul('');
      setSesiUnlockAt('');
      setSesiLockAt('');
      setPertemuanKe((prev) => prev + 1);
      await refreshBaseData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pertemuan');
    }
  };

  const handleUploadBahan = async (file: File | undefined) => {
    if (!file) return;
    setUploadingBahan(true);
    setError(null);
    try {
      const res = await lecturerApi.uploadBahanAjarFile(file);
      setBahanFileUrl(res.data.file_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah bahan ajar');
    } finally {
      setUploadingBahan(false);
    }
  };

  const handleCreateBahan = async (e: FormEvent) => {
    e.preventDefault();
    if (!kelas) return;
    const parsed = validateWithSchema(CreateBahanAjarSchema, {
      mata_kuliah_id: kelas.mataKuliah.id,
      judul: bahanJudul,
      tipe: bahanTipe,
      file_url: bahanFileUrl,
      is_library_master: true,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    try {
      await lecturerApi.createBahanAjar(parsed.data);
      setNotice('Bahan ajar berhasil ditambahkan ke Ruang Baca Virtual.');
      setBahanJudul('');
      setBahanFileUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan bahan ajar');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 space-y-4">
        <form
          onSubmit={handleCreateSesi}
          className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
        >
          <h2 className="font-display font-extrabold text-lg uppercase">Tambah Pertemuan Kuliah</h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={1}
              max={32}
              value={pertemuanKe}
              onChange={(e) => setPertemuanKe(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <select
              value={sesiMode}
              onChange={(e) =>
                setSesiMode(e.target.value as 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS')
              }
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="ONLINE_ASYNC">Daring Mandiri (Asinkron)</option>
              <option value="ONLINE_SYNC">Tatap Maya (Sinkron)</option>
              <option value="OFFLINE_CAMPUS">Tatap Muka Kampus</option>
            </select>
          </div>
          <input
            type="text"
            required
            value={sesiJudul}
            onChange={(e) => setSesiJudul(e.target.value)}
            placeholder="Judul topik pertemuan..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Jadwal Mulai / Buka Sesi (Opsional)
              </label>
              <input
                type="datetime-local"
                value={sesiUnlockAt}
                onChange={(e) => setSesiUnlockAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Batas Tutup Presensi (Opsional)
              </label>
              <input
                type="datetime-local"
                value={sesiLockAt}
                onChange={(e) => setSesiLockAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
          >
            Simpan Pertemuan
          </button>
        </form>

        <div className="space-y-2">
          {sesiList.map((s) => (
            <div
              key={s.id}
              className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <div>
                  <span className="font-mono font-bold">Pertemuan {s.pertemuanKe}:</span> {s.judul}
                </div>
                {(s.unlockAt || s.lockAt) && (
                  <div className="font-mono text-[10px] text-zinc-500 mt-0.5">
                    {s.unlockAt
                      ? `Mulai: ${new Date(s.unlockAt).toLocaleString('id-ID')}`
                      : 'Tanpa jadwal buka'}
                    {s.lockAt ? ` • Tutup: ${new Date(s.lockAt).toLocaleString('id-ID')}` : ''}
                  </div>
                )}
              </div>
              <span className="font-mono text-[11px] text-[#1D4ED8]">{s.deliveryMode}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-6">
        <form
          onSubmit={handleCreateBahan}
          className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-lg uppercase">
              Unggah Bahan Ajar
            </h2>
          </div>
          <input
            type="text"
            required
            value={bahanJudul}
            onChange={(e) => setBahanJudul(e.target.value)}
            placeholder="Judul modul / slide..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <select
            value={bahanTipe}
            onChange={(e) => setBahanTipe(e.target.value as 'pdf' | 'video' | 'slide' | 'link')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="pdf">PDF</option>
            <option value="slide">Slide Presentasi</option>
            <option value="video">Video Pembelajaran</option>
            <option value="link">Tautan Referensi</option>
          </select>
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
              onChange={(e) => void handleUploadBahan(e.target.files?.[0])}
            />
          </label>
          <button
            type="submit"
            disabled={uploadingBahan}
            className="px-5 py-2.5 rounded-full bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase cursor-pointer"
          >
            Simpan Bahan Ajar
          </button>
        </form>
      </div>
    </div>
  );
}
