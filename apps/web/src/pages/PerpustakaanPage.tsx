import { ArrowRight, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DIGITAL_LIBRARY_CATEGORIES,
  DIGITAL_LIBRARY_ITEMS,
  type DigitalLibraryCategory,
  type DigitalLibraryItemCategory,
} from '../data/digitalLibrary';

const PAGE_SIZE = 12;

const coverStyles: Record<DigitalLibraryItemCategory, string> = {
  'Kepemimpinan & Kebangsaan': 'from-[#182231] via-[#30465f] to-[#657f91]',
  'Teknologi & Digital': 'from-[#063f49] via-[#0c6870] to-[#77a49a]',
  'Ekonomi & Energi': 'from-[#382d22] via-[#79533a] to-[#bf9460]',
  'Kebijakan & Pembangunan': 'from-[#28352d] via-[#557357] to-[#a5a66f]',
  'Sosial & Pendidikan': 'from-[#402b3b] via-[#81566b] to-[#c18b81]',
};

const featuredItem = DIGITAL_LIBRARY_ITEMS[0];

export function PerpustakaanPage() {
  const [activeCategory, setActiveCategory] = useState<DigitalLibraryCategory>('Semua koleksi');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Perpustakaan Digital | STIEPI Padang';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const query = search.trim().toLocaleLowerCase('id-ID');
  const filteredItems = DIGITAL_LIBRARY_ITEMS.filter((item) => {
    const matchesCategory =
      activeCategory === 'Semua koleksi' || item.category === activeCategory;
    const matchesSearch =
      !query ||
      item.title.toLocaleLowerCase('id-ID').includes(query) ||
      item.category.toLocaleLowerCase('id-ID').includes(query);

    return matchesCategory && matchesSearch;
  });
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleItems = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleCategoryChange = (category: DigitalLibraryCategory) => {
    setActiveCategory(category);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <div className="bg-[#F7F5F0] text-[#18181B]">
      <section className="overflow-hidden bg-[#18181B] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#CCFF00] px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0A0A0A] sm:text-xs">
              <BookOpen className="h-3.5 w-3.5" />
              STIEPI // PERPUSTAKAAN DIGITAL
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold uppercase leading-[1.03] tracking-tight sm:text-6xl">
              Bacaan untuk membuka sudut pandang.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Temukan e-book dan kajian tentang kepemimpinan, teknologi, ekonomi, serta
              pembangunan. Baca PDF langsung di browser atau unduh untuk dibaca nanti.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#koleksi"
                className="inline-flex items-center gap-2 rounded-full bg-[#CCFF00] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] transition-colors hover:bg-[#b9eb00]"
              >
                Jelajahi koleksi
                <ArrowRight className="h-4 w-4" />
              </a>
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 sm:text-xs">
                {DIGITAL_LIBRARY_ITEMS.length} dokumen PDF pilihan
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 sm:p-8">
            <div className="absolute right-8 top-8 h-24 w-24 rounded-full bg-[#CCFF00]/10 blur-2xl" />
            <div className="relative mx-auto max-w-[17rem] rotate-[-2deg] overflow-hidden rounded-xl border border-white/20 bg-gradient-to-br from-[#063f49] via-[#0c6870] to-[#77a49a] p-6 shadow-2xl sm:p-8">
              <div className="flex items-center justify-between border-b border-white/30 pb-3 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-white/80">
                <span>Rak pilihan</span>
                <span>01 / PDF</span>
              </div>
              <div className="flex min-h-52 flex-col justify-between py-6 sm:min-h-60">
                <BookOpen className="h-7 w-7 text-[#CCFF00]" />
                <div>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-white/70">
                    Bacaan unggulan
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold uppercase leading-tight text-white sm:text-3xl">
                    {featuredItem.title}
                  </h2>
                </div>
              </div>
              <div className="border-t border-white/30 pt-3 font-mono text-[9px] uppercase tracking-widest text-white/70">
                {featuredItem.category}
              </div>
            </div>
            <p className="relative mt-5 text-center font-mono text-[10px] uppercase tracking-widest text-zinc-400">
              Buka dokumen tanpa meninggalkan koleksi
            </p>
          </div>
        </div>
      </section>

      <section id="koleksi" className="scroll-mt-24 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#1D4ED8] sm:text-xs">
                RAK BACA DIGITAL
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold uppercase leading-tight sm:text-4xl">
                Jelajahi koleksi
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                Pilih tema atau cari judul. Koleksi ini berisi dokumen PDF; jurnal akademik akan
                ditambahkan saat tersedia.
              </p>
            </div>

            <label className="relative block w-full lg:max-w-sm">
              <span className="sr-only">Cari bacaan berdasarkan judul atau tema</span>
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="Cari judul atau tema..."
                aria-label="Cari bacaan berdasarkan judul atau tema"
                className="w-full rounded-full border border-zinc-300 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#18181B] focus:ring-2 focus:ring-[#18181B]/10"
              />
            </label>
          </div>

          <div className="mb-7 flex gap-2 overflow-x-auto pb-2" aria-label="Filter kategori koleksi">
            {DIGITAL_LIBRARY_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={activeCategory === category}
                onClick={() => handleCategoryChange(category)}
                className={`shrink-0 rounded-full px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors sm:text-xs ${
                  activeCategory === category
                    ? 'bg-[#18181B] text-white'
                    : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="mb-4 flex items-center justify-between gap-3 border-b border-zinc-200 pb-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500 sm:text-xs">
              {filteredItems.length} bacaan ditemukan
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 sm:text-xs">
              PDF · Baca atau unduh
            </p>
          </div>

          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
              <Search className="mx-auto h-7 w-7 text-zinc-400" />
              <p className="mt-3 text-sm font-semibold">Belum ada bacaan yang cocok.</p>
              <button
                type="button"
                onClick={() => {
                  handleSearchChange('');
                  handleCategoryChange('Semua koleksi');
                }}
                className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-[#1D4ED8] underline underline-offset-4"
              >
                Hapus filter
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleItems.map((item, index) => {
                const documentUrl = `/library/${item.fileName}`;

                return (
                  <article
                    key={item.fileName}
                    className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div
                      className={`relative flex aspect-[4/3] flex-col justify-between overflow-hidden bg-gradient-to-br p-5 text-white ${coverStyles[item.category]}`}
                    >
                      <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full border border-white/20" />
                      <div className="absolute -right-1 -top-3 h-28 w-28 rounded-full border border-white/20" />
                      <div className="relative flex items-center justify-between font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-white/80">
                        <span>STIEPI · Koleksi digital</span>
                        <span>{String((currentPage - 1) * PAGE_SIZE + index + 1).padStart(2, '0')}</span>
                      </div>
                      <div className="relative max-w-[18rem]">
                        <BookOpen className="mb-3 h-5 w-5 text-[#CCFF00]" />
                        <h3 className="font-display text-xl font-extrabold uppercase leading-tight sm:text-2xl">
                          {item.title}
                        </h3>
                      </div>
                      <span className="relative border-t border-white/30 pt-2 font-mono text-[9px] uppercase tracking-wider text-white/80">
                        {item.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 p-4">
                      <a
                        href={documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Baca ${item.title} dalam PDF`}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#18181B] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-zinc-700"
                      >
                        Baca PDF
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={documentUrl}
                        download={item.fileName}
                        aria-label={`Unduh ${item.title}`}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 transition-colors hover:bg-[#F7F5F0]"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-zinc-200 pt-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 sm:text-xs">
                Halaman {currentPage} dari {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
