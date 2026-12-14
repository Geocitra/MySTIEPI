import { ArrowRight, BookOpen, Lock, Unlock } from 'lucide-react';
import type { UnifiedLibraryBook } from './libraryTypes';

interface PerpustakaanHeroSectionProps {
  publicCount: number;
  studentCount: number;
  featuredItem: UnifiedLibraryBook;
  onSelectPublic: () => void;
  onSelectStudent: () => void;
  onOpenFeatured: () => void;
}

export function PerpustakaanHeroSection({
  publicCount,
  studentCount,
  featuredItem,
  onSelectPublic,
  onSelectStudent,
  onOpenFeatured,
}: PerpustakaanHeroSectionProps) {
  return (
    <section className="overflow-hidden bg-[#18181B] text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#CCFF00] px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0A0A0A] sm:text-xs">
            <BookOpen className="h-3.5 w-3.5" />
            STIEPI // PERPUSTAKAAN UMUM &amp; RUANG BACA VIRTUAL
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold uppercase leading-[1.03] tracking-tight sm:text-5xl">
            Bacaan untuk membuka sudut pandang.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            Dua ruang dalam satu perpustakaan: <strong>Perpustakaan Digital Umum</strong> yang
            terbuka gratis untuk siapa saja tanpa login, dan{' '}
            <strong>Ruang Baca Virtual (RBV)</strong> berisi modul mata kuliah khusus mahasiswa
            STIEPI — seluruhnya dibaca dalam mode <strong>Flipbook halaman penuh</strong>.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#koleksi"
              onClick={onSelectPublic}
              className="inline-flex items-center gap-2 rounded-full bg-[#CCFF00] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] transition-colors hover:bg-[#b9eb00]"
            >
              <Unlock className="h-3.5 w-3.5" />
              E-Book Umum ({publicCount} Gratis)
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#koleksi"
              onClick={onSelectStudent}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/20"
            >
              <Lock className="h-3.5 w-3.5 text-red-400" />
              Materi Kuliah RBV ({studentCount})
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 sm:p-7">
          <div
            onClick={onOpenFeatured}
            className="relative mx-auto max-w-[17rem] rotate-[-2deg] cursor-pointer overflow-hidden rounded-xl border border-white/20 bg-gradient-to-br from-[#063f49] via-[#0c6870] to-[#77a49a] p-6 shadow-2xl transition hover:rotate-0"
          >
            <div className="flex items-center justify-between border-b border-white/30 pb-3 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-white/80">
              <span>Koleksi terbuka</span>
              <span>FLIPBOOK 3D</span>
            </div>
            <div className="flex min-h-44 flex-col justify-between py-5">
              <BookOpen className="h-7 w-7 text-[#CCFF00]" />
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-white/70">
                  Bacaan unggulan umum
                </p>
                <h2 className="mt-2 font-display text-xl font-extrabold uppercase leading-tight text-white">
                  {featuredItem.title}
                </h2>
              </div>
            </div>
            <div className="border-t border-white/30 pt-3 font-mono text-[9px] uppercase tracking-widest text-white/70">
              {featuredItem.category}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
