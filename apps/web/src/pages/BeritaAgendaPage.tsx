import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Newspaper,
  Search,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CAMPUS_INFO, CAMPUS_NEWS } from '../data/campusData';
import { publicApi, type CmsPostItem } from '../lib/api';

const NEWS_IMAGES = [
  '/images/news/news-umkm.jpg',
  '/images/news/news-akreditasi.jpg',
  '/images/news/news-ppid.jpg',
  '/images/news/news-coaching.jpg',
];

const PAGE_SIZE = 4;

function fallbackPosts(): CmsPostItem[] {
  const base = CAMPUS_NEWS.map((n, idx) => ({
    id: n.id,
    tipe: (idx === 0 || idx === 3 ? 'AGENDA' : 'BERITA') as 'BERITA' | 'AGENDA',
    judul: n.title,
    slug: n.id,
    ringkasan: n.summary,
    konten: `${n.summary} Informasi resmi STIE Perbankan Indonesia Padang.`,
    thumbnailUrl: NEWS_IMAGES[idx % NEWS_IMAGES.length],
    eventDate: null,
    publishedAt: new Date().toISOString(),
  }));

  return [
    {
      id: 'investor-day-agenda',
      tipe: 'AGENDA',
      judul: 'STIEPI Investor Day & Pitch Clinic Semester Genap 2026',
      slug: 'stiepi-investor-day-pitch-clinic-2026',
      ringkasan:
        'Ajang pitching tenant Business Lab STIEPI di hadapan mentor industri, mitra Bank Nagari, dan angel investor.',
      konten:
        'STIEPI Venture Network kembali menggelar Investor Day semesteran sebagai puncak inkubasi STIEPI Business Lab.',
      thumbnailUrl: '/images/banners/investor-day-hero.jpg',
      eventDate: '2026-12-18T09:00:00+07:00',
      publishedAt: new Date().toISOString(),
    },
    {
      id: 'open-lsp-news',
      tipe: 'BERITA',
      judul: 'Pendaftaran Open LSP Certification Terbuka untuk Umum & UMKM',
      slug: 'open-lsp-certification-batch-perbankan-umkm',
      ringkasan:
        'STIEPI Professional Academy membuka batch baru sertifikasi kompetensi BNSP Perbankan, Akuntansi, dan Digital Marketing.',
      konten:
        'Program sertifikasi kompetensi di STIEPI Professional Academy kini dapat diikuti oleh mahasiswa maupun masyarakat umum dan pelaku UMKM.',
      thumbnailUrl: '/images/saturdays/lsp-card.jpg',
      eventDate: null,
      publishedAt: new Date().toISOString(),
    },
    ...base,
  ];
}

export function BeritaAgendaPage() {
  const [filter, setFilter] = useState<'ALL' | 'BERITA' | 'AGENDA'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState<CmsPostItem[]>([]);

  useEffect(() => {
    void publicApi.listCmsPosts(filter === 'ALL' ? undefined : filter).then((res) => {
      if (res?.data && res.data.length > 0) {
        setPosts(res.data);
      } else {
        const fb = fallbackPosts();
        setPosts(filter === 'ALL' ? fb : fb.filter((p) => p.tipe === filter));
      }
      setPage(1);
    });
  }, [filter]);

  const filtered = posts.filter(
    (p) =>
      p.judul.toLowerCase().includes(search.trim().toLowerCase()) ||
      (p.ringkasan ?? '').toLowerCase().includes(search.trim().toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="bg-white text-[#18181B]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#18181B] text-white border-b border-zinc-200">
        <img
          src="/images/banners/berita-hero.jpg"
          alt="Berita dan Agenda Sivitas Akademika STIEPI Padang"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/30" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 sm:py-24">
          <div className="inline-block bg-[#DC171F] text-white font-mono text-xs font-bold uppercase tracking-[0.2em] px-3 py-1 mb-4">
            BERITA &amp; AGENDA // {CAMPUS_INFO.shortName} PADANG
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight leading-[0.98]">
            KABAR KAMPUS &amp; KALENDER KEGIATAN
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl mt-4 leading-relaxed">
            Ikuti perkembangan terbaru STIE Perbankan Indonesia, jadwal STIEPI Investor Day,
            pelatihan LSP, pengabdian masyarakat UMKM, dan agenda akademik semesteran.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {(['ALL', 'BERITA', 'AGENDA'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilter(t)}
                className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                  filter === t
                    ? 'bg-[#18181B] text-white'
                    : 'bg-[#F4F1EA] text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {t === 'BERITA' && <Newspaper className="w-3.5 h-3.5" />}
                {t === 'AGENDA' && <Calendar className="w-3.5 h-3.5" />}
                {t === 'ALL' ? 'Semua Kabar' : t}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari berita atau agenda..."
              className="w-full pl-10 pr-4 py-2 rounded-full border border-zinc-300 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {paginated.map((post) => (
            <Link
              key={post.id}
              to={`/berita/${post.slug}`}
              state={{ post }}
              className="group bg-[#F7F5F0] rounded-2xl overflow-hidden border border-zinc-200 flex flex-col justify-between hover:bg-[#F4F1EA] transition-colors"
            >
              {post.thumbnailUrl && (
                <div className="h-56 overflow-hidden bg-zinc-200">
                  <img
                    src={post.thumbnailUrl}
                    alt={post.judul}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] mb-2">
                    <span className="font-bold text-[#DC171F] uppercase">{post.tipe}</span>
                    <span className="text-zinc-500">
                      {new Date(post.eventDate || post.publishedAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-xl leading-snug group-hover:underline">
                    {post.judul}
                  </h2>
                  <p className="text-xs text-zinc-600 mt-2 leading-relaxed line-clamp-3">
                    {post.ringkasan || post.konten}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider">
                  Baca Selengkapnya <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-zinc-200">
            <span className="font-mono text-xs text-zinc-500">
              Halaman {safePage} dari {totalPages} • Total {filtered.length} publikasi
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
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  className={`w-9 h-9 rounded-full text-xs font-mono font-bold cursor-pointer transition-colors ${
                    safePage === num
                      ? 'bg-[#18181B] text-white'
                      : 'bg-[#F4F1EA] text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {num}
                </button>
              ))}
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
      </section>
    </div>
  );
}

export function BeritaDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<CmsPostItem | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
    void publicApi
      .listCmsPosts()
      .then((res) => {
        const list = res?.data && res.data.length > 0 ? res.data : fallbackPosts();
        const found = list.find((p) => p.slug === slug) ?? null;
        setPost(found);
      })
      .finally(() => setLoaded(true));
  }, [slug]);

  if (!loaded) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center text-sm text-zinc-500">
        Memuat artikel...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <p className="text-sm text-zinc-600">Artikel berita atau pengumuman tidak ditemukan.</p>
        <Link
          to="/berita"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#18181B] text-white text-xs font-mono font-bold uppercase"
        >
          Kembali ke Berita &amp; Agenda
        </Link>
      </div>
    );
  }

  return (
    <article className="bg-white text-[#18181B]">
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
        <Link
          to="/berita"
          className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase text-zinc-600 hover:text-[#18181B]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Berita &amp; Agenda
        </Link>

        <div className="space-y-3">
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="px-2.5 py-0.5 rounded-full bg-[#DC171F] text-white font-bold">
              {post.tipe}
            </span>
            <span className="text-zinc-500">
              {new Date(post.eventDate || post.publishedAt).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-tight">
            {post.judul}
          </h1>
          {post.ringkasan && <p className="text-base text-zinc-600">{post.ringkasan}</p>}
        </div>

        {post.thumbnailUrl && (
          <div className="rounded-2xl overflow-hidden bg-zinc-100 max-h-[440px]">
            <img src={post.thumbnailUrl} alt={post.judul} className="w-full h-full object-cover" />
          </div>
        )}

        <div className="prose prose-zinc max-w-none text-sm sm:text-base leading-relaxed text-zinc-700 whitespace-pre-line">
          {post.konten}
        </div>
      </div>
    </article>
  );
}
