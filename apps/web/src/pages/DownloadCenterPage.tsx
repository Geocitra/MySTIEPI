import { BookOpen, ChevronLeft, ChevronRight, Download, FileText, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CAMPUS_INFO } from '../data/campusData';
import { publicApi, resolveDownloadUrl, type PublicDocumentItem } from '../lib/api';

const DOC_PAGE_SIZE = 6;

const DOC_CATEGORIES = [
  { key: 'ALL', label: 'Semua Dokumen' },
  { key: 'AKREDITASI', label: 'SK Akreditasi' },
  { key: 'KALENDER_AKADEMIK', label: 'Kalender Akademik' },
  { key: 'PANDUAN', label: 'Buku Panduan' },
  { key: 'LAPORAN_AMI', label: 'Laporan AMI' },
  { key: 'LAPORAN_KEUANGAN', label: 'Laporan Keuangan' },
];

export function DownloadCenterPage() {
  const [docCategory, setDocCategory] = useState('ALL');
  const [docSearch, setDocSearch] = useState('');
  const [page, setPage] = useState(1);
  const [documents, setDocuments] = useState<PublicDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setFetchError(null);
    void publicApi
      .listPublicDocuments(docCategory)
      .then((res) => {
        if (res?.data) setDocuments(res.data);
        setPage(1);
      })
      .catch(() => setFetchError('Gagal memuat daftar dokumen dari server.'))
      .finally(() => setLoading(false));
  }, [docCategory]);

  const filteredDocs = documents.filter(
    (d) =>
      d.judul.toLowerCase().includes(docSearch.trim().toLowerCase()) ||
      (d.deskripsi ?? '').toLowerCase().includes(docSearch.trim().toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filteredDocs.length / DOC_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedDocs = filteredDocs.slice((safePage - 1) * DOC_PAGE_SIZE, safePage * DOC_PAGE_SIZE);

  return (
    <div className="bg-white text-[#18181B]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#18181B] text-white border-b border-zinc-200">
        <img
          src="/images/banners/unduh-hero.jpg"
          alt="Pusat Unduh Dokumen Resmi STIEPI Padang"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/30" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 sm:py-24">
          <div className="inline-block bg-[#DC171F] text-white font-mono text-xs font-bold uppercase tracking-[0.2em] px-3 py-1 mb-4">
            DOWNLOAD CENTER // {CAMPUS_INFO.shortName} PADANG
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight leading-[0.98] max-w-4xl">
            PUSAT UNDUH DOKUMEN RESMI
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl mt-4 leading-relaxed">
            Unduh langsung dokumen SK Akreditasi LAMEMBA, Kalender Akademik, Buku Panduan
            MySTIEPI, Laporan AMI LPM, dan Laporan Keuangan Publik langsung dari server internal
            kampus — tanpa link eksternal yang rawan rusak.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-14 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {DOC_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setDocCategory(c.key)}
                className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors ${docCategory === c.key
                    ? 'bg-[#18181B] text-white'
                    : 'bg-[#F4F1EA] text-zinc-700 hover:bg-zinc-200'
                  }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={docSearch}
              onChange={(e) => {
                setDocSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari dokumen akreditasi, panduan..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-zinc-300 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 bg-[#F7F5F0] rounded-2xl text-center text-xs font-mono text-zinc-500">
            Memuat daftar dokumen resmi...
          </div>
        ) : fetchError ? (
          <div className="p-8 bg-red-50 border border-red-200 rounded-2xl text-center text-sm text-red-700 font-medium">
            {fetchError}
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="p-10 bg-[#F7F5F0] rounded-2xl text-center space-y-2">
            <FileText className="w-8 h-8 mx-auto text-zinc-400" />
            <p className="text-sm font-semibold">
              Belum ada dokumen yang cocok dengan pencarian Anda.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedDocs.map((doc) => {
                const downloadHref = resolveDownloadUrl(doc.fileUrl);
                return (
                  <div
                    key={doc.id}
                    className="p-6 bg-[#F7F5F0] rounded-2xl flex flex-col justify-between gap-5 border border-zinc-200"
                  >
                    <div>
                      <div className="flex items-center justify-between font-mono text-[11px] mb-2">
                        <span className="font-bold text-[#DC171F] uppercase">
                          {doc.kategori.replace(/_/g, ' ')}
                        </span>
                        <span className="text-zinc-500">
                          {new Date(doc.createdAt).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                      <h2 className="font-sans font-bold text-base leading-snug">{doc.judul}</h2>
                      {doc.deskripsi && (
                        <p className="text-xs text-zinc-600 mt-2 leading-relaxed">{doc.deskripsi}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-zinc-200">
                      <Link
                        to={`/perpustakaan/baca/pubdoc-${doc.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#DC171F] text-white text-xs font-semibold hover:bg-red-700"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Baca Flipbook
                      </Link>
                      <a
                        href={downloadHref}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#18181B] text-white text-xs font-semibold hover:bg-zinc-800"
                      >
                        <Download className="w-3.5 h-3.5" /> Unduh
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-zinc-200">
                <span className="font-mono text-xs text-zinc-500">
                  Halaman {safePage} dari {totalPages} • Total {filteredDocs.length} dokumen
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-zinc-300 text-xs font-semibold disabled:opacity-40 hover:bg-[#F7F5F0] cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-zinc-300 text-xs font-semibold disabled:opacity-40 hover:bg-[#F7F5F0] cursor-pointer"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
