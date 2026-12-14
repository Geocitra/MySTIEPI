import {
  CMS_POST_TYPES,
  CreateCmsPostSchema,
  CreatePublicDocumentSchema,
  PUBLIC_DOC_CATEGORIES,
  type CmsPostType,
  type PublicDocCategory,
} from '@mystiepi/shared';
import { FileUp } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { adminApi, type MataKuliahItem } from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminCmsTabProps {
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminCmsTab({ onError, onNotice }: AdminCmsTabProps) {
  const [docKat, setDocKat] = useState<PublicDocCategory>('AKREDITASI');
  const [docJudul, setDocJudul] = useState('');
  const [docDesk, setDocDesk] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [kodeBahanAjar, setKodeBahanAjar] = useState('');
  const [edisi, setEdisi] = useState('');
  const [jumlahModul, setJumlahModul] = useState('');
  const [isbn, setIsbn] = useState('');
  const [tinjauanUrl, setTinjauanUrl] = useState('');
  const [daftarIsiUrl, setDaftarIsiUrl] = useState('');
  const [selectedMkIds, setSelectedMkIds] = useState<string[]>([]);
  const [mkOptions, setMkOptions] = useState<MataKuliahItem[]>([]);
  const [uploadingSlot, setUploadingSlot] = useState<'main' | 'tinjauan' | 'daftar_isi' | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .listMataKuliah()
      .then((res) => {
        if (active) setMkOptions(res.data);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const [postTipe, setPostTipe] = useState<CmsPostType>('BERITA');
  const [postJudul, setPostJudul] = useState('');
  const [postSlug, setPostSlug] = useState('');
  const [postKonten, setPostKonten] = useState('');

  const handleUploadPublicDoc = async (
    file: File | undefined,
    slot: 'main' | 'tinjauan' | 'daftar_isi' = 'main'
  ) => {
    if (!file) return;
    setUploadingSlot(slot);
    onError(null);
    try {
      const res = await adminApi.uploadPublicDoc(file);
      if (slot === 'main') setDocUrl(res.data.file_url);
      if (slot === 'tinjauan') setTinjauanUrl(res.data.file_url);
      if (slot === 'daftar_isi') setDaftarIsiUrl(res.data.file_url);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengunggah PDF publik');
    } finally {
      setUploadingSlot(null);
    }
  };

  const toggleMkSelection = (mkId: string) => {
    setSelectedMkIds((prev) =>
      prev.includes(mkId) ? prev.filter((id) => id !== mkId) : [...prev, mkId]
    );
  };

  const handlePublishDoc = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreatePublicDocumentSchema, {
      kategori: docKat,
      judul: docJudul,
      ...(docDesk.trim() ? { deskripsi: docDesk.trim() } : {}),
      file_url: docUrl,
      ...(kodeBahanAjar.trim() ? { kode_bahan_ajar: kodeBahanAjar.trim() } : {}),
      ...(edisi.trim() ? { edisi: edisi.trim() } : {}),
      ...(jumlahModul.trim() ? { jumlah_modul: Number(jumlahModul) } : {}),
      ...(isbn.trim() ? { isbn: isbn.trim() } : {}),
      ...(tinjauanUrl.trim() ? { tinjauan_url: tinjauanUrl.trim() } : {}),
      ...(daftarIsiUrl.trim() ? { daftar_isi_url: daftarIsiUrl.trim() } : {}),
      ...(selectedMkIds.length > 0 ? { mata_kuliah_ids: selectedMkIds } : {}),
      is_published: true,
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.createPublicDocument(parsed.data);
      const isBmpDoc = Boolean(kodeBahanAjar.trim() || selectedMkIds.length > 0);
      onNotice(
        docKat === 'EBOOK_UMUM'
          ? isBmpDoc
            ? 'BMP / Bahan Ajar berhasil diterbitkan ke Perpustakaan Digital (RBV).'
            : 'E-Book Umum berhasil diterbitkan ke Perpustakaan Digital Umum.'
          : 'Dokumen publik berhasil diterbitkan ke Pusat Unduh.'
      );
      setDocJudul('');
      setDocDesk('');
      setDocUrl('');
      setKodeBahanAjar('');
      setEdisi('');
      setJumlahModul('');
      setIsbn('');
      setTinjauanUrl('');
      setDaftarIsiUrl('');
      setSelectedMkIds([]);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menerbitkan dokumen');
    }
  };

  const handlePublishPost = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateCmsPostSchema, {
      tipe: postTipe,
      judul: postJudul,
      slug: postSlug,
      konten: postKonten,
      is_published: true,
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.createCmsPost(parsed.data);
      onNotice('Post berita/agenda berhasil diterbitkan.');
      setPostJudul('');
      setPostSlug('');
      setPostKonten('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menerbitkan berita/agenda');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <form
        onSubmit={handlePublishDoc}
        className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <h2 className="font-display font-bold text-base uppercase">
          Publish Dokumen Pusat Unduh
        </h2>
        <select
          value={docKat}
          onChange={(e) => setDocKat(e.target.value as PublicDocCategory)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        >
          {PUBLIC_DOC_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'EBOOK_UMUM' ? 'EBOOK_UMUM (Masuk Perpustakaan Digital Umum)' : c}
            </option>
          ))}
        </select>
        <input
          type="text"
          required
          placeholder="Judul dokumen / e-book"
          value={docJudul}
          onChange={(e) => setDocJudul(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <input
          type="text"
          placeholder="Ringkasan / sinopsis singkat (opsional)"
          value={docDesk}
          onChange={(e) => setDocDesk(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F7F5F0] border border-dashed border-zinc-400 cursor-pointer text-xs">
          <span className="truncate">
            {uploadingSlot === 'main' ? 'Mengunggah...' : docUrl || 'Upload PDF Dokumen'}
          </span>
          <FileUp className="w-4 h-4 shrink-0" />
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => void handleUploadPublicDoc(e.target.files?.[0], 'main')}
          />
        </label>
        <details className="rounded-xl bg-[#F7F5F0] border border-zinc-200 p-3 space-y-2.5">
          <summary className="text-xs font-mono font-bold uppercase text-zinc-700 cursor-pointer">
            Metadata Bahan Ajar / BMP (Opsional)
          </summary>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <input
              type="text"
              placeholder="Kode BMP (mis. EKMA4116)"
              value={kodeBahanAjar}
              onChange={(e) => setKodeBahanAjar(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-zinc-300 text-xs"
            />
            <input
              type="text"
              placeholder="Edisi (mis. Edisi 3)"
              value={edisi}
              onChange={(e) => setEdisi(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-zinc-300 text-xs"
            />
            <input
              type="number"
              min={1}
              max={30}
              placeholder="Jumlah Modul"
              value={jumlahModul}
              onChange={(e) => setJumlahModul(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-zinc-300 text-xs"
            />
            <input
              type="text"
              placeholder="ISBN (opsional)"
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-zinc-300 text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-dashed border-zinc-400 cursor-pointer text-[11px]">
              <span className="truncate">
                {uploadingSlot === 'tinjauan' ? 'Mengunggah...' : tinjauanUrl || 'PDF Tinjauan MK (Opsional)'}
              </span>
              <FileUp className="w-3.5 h-3.5 shrink-0" />
              <input
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => void handleUploadPublicDoc(e.target.files?.[0], 'tinjauan')}
              />
            </label>
            <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-dashed border-zinc-400 cursor-pointer text-[11px]">
              <span className="truncate">
                {uploadingSlot === 'daftar_isi' ? 'Mengunggah...' : daftarIsiUrl || 'PDF Daftar Isi (Opsional)'}
              </span>
              <FileUp className="w-3.5 h-3.5 shrink-0" />
              <input
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => void handleUploadPublicDoc(e.target.files?.[0], 'daftar_isi')}
              />
            </label>
          </div>
          {mkOptions.length > 0 && (
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase text-zinc-600">
                Tautkan Mata Kuliah / Prodi ({selectedMkIds.length} dipilih)
              </p>
              <div className="max-h-32 overflow-y-auto rounded-lg bg-white border border-zinc-200 p-2 space-y-1">
                {mkOptions.map((mk) => (
                  <label key={mk.id} className="flex items-center gap-2 text-xs text-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedMkIds.includes(mk.id)}
                      onChange={() => toggleMkSelection(mk.id)}
                    />
                    <span className="font-mono text-[11px]">{mk.kodeMk}</span>
                    <span className="truncate">{mk.namaMk}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </details>
        <button
          type="submit"
          disabled={uploadingSlot !== null}
          className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
        >
          Publish Dokumen
        </button>
      </form>

      <form
        onSubmit={handlePublishPost}
        className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <h2 className="font-display font-bold text-base uppercase">Publish Berita / Agenda</h2>
        <select
          value={postTipe}
          onChange={(e) => setPostTipe(e.target.value as CmsPostType)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        >
          {CMS_POST_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <input
          type="text"
          required
          placeholder="Judul berita/agenda"
          value={postJudul}
          onChange={(e) => setPostJudul(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <input
          type="text"
          required
          placeholder="slug-url-berita"
          value={postSlug}
          onChange={(e) => setPostSlug(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <textarea
          required
          rows={3}
          placeholder="Konten lengkap..."
          value={postKonten}
          onChange={(e) => setPostKonten(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer"
        >
          Publish Berita/Agenda
        </button>
      </form>
    </div>
  );
}
