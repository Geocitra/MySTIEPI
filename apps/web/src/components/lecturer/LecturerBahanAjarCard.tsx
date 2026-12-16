import { CreateBahanAjarSchema } from '@mystiepi/shared';
import { BookOpen, Edit3, FileUp, Link2, Trash2, Video } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { lecturerApi } from '../../lib/lecturerApi';
import { studentApi, type BahanAjarItem, type SesiKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

interface LecturerBahanAjarCardProps {
  mataKuliahId: string;
  sesiList: SesiKuliahItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function LecturerBahanAjarCard({
  mataKuliahId,
  sesiList,
  onRefresh,
  onError,
  onNotice,
}: LecturerBahanAjarCardProps) {
  const [bahanSesiId, setBahanSesiId] = useState('');
  const [bahanJudul, setBahanJudul] = useState('');
  const [bahanTipe, setBahanTipe] = useState<'pdf' | 'video' | 'slide' | 'link'>('pdf');
  const [videoSourceMode, setVideoSourceMode] = useState<'embed' | 'upload'>('embed');
  const [bahanFileUrl, setBahanFileUrl] = useState('');
  const [bahanIsLibraryMaster, setBahanIsLibraryMaster] = useState(false);
  const [uploadingBahan, setUploadingBahan] = useState(false);
  const [rbvMaterials, setRbvMaterials] = useState<BahanAjarItem[]>([]);

  useEffect(() => {
    let active = true;
    studentApi
      .listRbv()
      .then((res) => {
        if (!active || !Array.isArray(res.data)) return;
        setRbvMaterials(res.data.filter((b) => b.mataKuliah?.id === mataKuliahId));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mataKuliahId, sesiList]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editJudul, setEditJudul] = useState('');

  const handleUploadBahan = async (file: File | undefined) => {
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
    try {
      await lecturerApi.createBahanAjar(parsed.data);
      onNotice('Bahan ajar berhasil ditambahkan & tersedia untuk mahasiswa.');
      setBahanJudul('');
      setBahanFileUrl('');
      setBahanIsLibraryMaster(false);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan bahan ajar');
    }
  };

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
    try {
      await lecturerApi.deleteBahanAjar(bahanId);
      onNotice('Bahan ajar dihapus.');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus bahan ajar');
    }
  };

  const sessionMaterials = sesiList.flatMap((s) =>
    (s.bahanAjars ?? []).map((b) => ({
      ...b,
      sesiLabel: s.pertemuanKe === 0 ? 'Pendahuluan' : `Sesi ${s.pertemuanKe}`,
    }))
  );
  const seenIds = new Set(sessionMaterials.map((b) => b.id));
  const allMaterials = [
    ...sessionMaterials,
    ...rbvMaterials
      .filter((b) => !seenIds.has(b.id))
      .map((b) => ({
        ...b,
        sesiLabel: 'Umum / RBV',
      })),
  ];

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleCreateBahan}
        className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#DC171F]" />
          <h2 className="font-display font-extrabold text-lg uppercase">Unggah Bahan Ajar</h2>
        </div>

        <select
          aria-label="Pilih Sesi Perkuliahan"
          value={bahanSesiId}
          onChange={(e) => setBahanSesiId(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        >
          <option value="">Semua Kelas / Ruang Baca Virtual (Umum)</option>
          {sesiList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.pertemuanKe === 0 ? 'Pendahuluan (Sesi 0)' : `Sesi ${s.pertemuanKe}`} — {s.judul}
            </option>
          ))}
        </select>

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
                  onChange={(e) => void handleUploadBahan(e.target.files?.[0])}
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
              onChange={(e) => void handleUploadBahan(e.target.files?.[0])}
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

        <button
          type="submit"
          disabled={uploadingBahan}
          className="px-5 py-2.5 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer"
        >
          Simpan Bahan Ajar
        </button>
      </form>

      {allMaterials.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-2">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
            Daftar Bahan Ajar Terunggah ({allMaterials.length})
          </div>
          {allMaterials.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-[#F7F5F0] px-3 py-2 text-xs"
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
                      [{m.sesiLabel} • {m.tipe}]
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
                <button
                  type="button"
                  onClick={() => void handleDeleteBahan(m.id)}
                  aria-label={`Hapus bahan ajar ${m.judul}`}
                  className="rounded-lg border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
