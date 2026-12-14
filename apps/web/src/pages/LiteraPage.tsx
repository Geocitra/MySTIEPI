import { ArrowRight, ArrowUpRight, Award, BookOpen, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { publicApi } from '../lib/api';

type PublicSkemaListItem = NonNullable<Awaited<ReturnType<typeof publicApi.listSkemas>>>['data'][number];

const contactHref = (subject: string) =>
  `mailto:info@stiepi.ac.id?subject=${encodeURIComponent(subject)}`;

export function LiteraPage() {
  const [skemas, setSkemas] = useState<PublicSkemaListItem[]>([]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'LITERA | Pelatihan & Sertifikasi Umum';
    let active = true;
    publicApi
      .listSkemas()
      .then((res) => {
        if (active && res && Array.isArray(res.data)) {
          setSkemas(res.data.slice(0, 4));
        }
      })
      .catch(() => null);
    return () => {
      active = false;
      document.title = previousTitle;
    };
  }, []);

  return (
    <div id="top" className="bg-[#F7F5F0] text-[#18181B]">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-[#F7F5F0]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5" aria-label="LITERA beranda">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#18181B] text-[#CCFF00]">
              <BookOpen className="h-4 w-4" />
            </span>
            <span>
              <span className="block font-display text-sm font-extrabold uppercase tracking-wide">
                LITERA
              </span>
              <span className="block font-mono text-[9px] uppercase tracking-widest text-zinc-500">
                Program umum
              </span>
            </span>
          </a>
          <nav aria-label="Navigasi LITERA" className="hidden items-center gap-6 sm:flex">
            <a
              href="#pelatihan"
              className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-700 hover:text-[#DC171F]"
            >
              Pelatihan
            </a>
            <a
              href="#sertifikasi"
              className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-700 hover:text-[#DC171F]"
            >
              Sertifikasi
            </a>
          </nav>
          <a
            href={contactHref('Informasi Program Umum LITERA')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-zinc-800 sm:text-xs"
          >
            Tanya program
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <section className="overflow-hidden bg-[#18181B] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#CCFF00] px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0A0A0A] sm:text-xs">
              <BookOpen className="h-3.5 w-3.5" />
              LITERA // PROGRAM UNTUK UMUM
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold uppercase leading-[1.03] tracking-tight sm:text-6xl">
              Belajar keterampilan. Siapkan sertifikasi.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Temukan program pelatihan dan sertifikasi kompetensi yang dirancang untuk peserta
              umum. Informasi jadwal, biaya, dan persyaratan akan ditampilkan saat katalog publik
              dibuka.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#program"
                className="inline-flex items-center gap-2 rounded-full bg-[#CCFF00] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] transition-colors hover:bg-[#b9eb00]"
              >
                Lihat pilihan program
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={contactHref('Informasi Program Umum LITERA')}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10"
              >
                Tanya tim LITERA
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/15 pt-5 font-mono text-[10px] uppercase tracking-wider text-zinc-300 sm:text-xs">
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-[#CCFF00]" />
                Terbuka untuk peserta umum
              </span>
              <span className="inline-flex items-center gap-2">
                <Award className="h-4 w-4 text-[#CCFF00]" />
                Pelatihan &amp; sertifikasi
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <img
              src="/images/campus/training-offline-lab.jpg"
              alt="Suasana pelatihan di ruang praktik STIEPI"
              className="aspect-[4/3] w-full rounded-[2rem] object-cover"
            />
            <div className="absolute -bottom-4 right-3 max-w-[18rem] rounded-2xl bg-white p-4 text-[#18181B] shadow-xl sm:right-6 sm:p-5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Katalog aktif · {skemas.length > 0 ? `${skemas.length}+ Program` : 'Terintegrasi'}
              </span>
              <p className="mt-1 text-sm font-semibold leading-snug">
                Daftar langsung ke pelatihan &amp; sertifikasi resmi di portal Academy STIEPI.
              </p>
              <a
                href="/lsp"
                className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#DC171F] hover:underline"
              >
                Buka Katalog Lengkap <ArrowRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="program" className="scroll-mt-24 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 max-w-2xl sm:mb-10">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#DC171F] sm:text-xs">
              PROGRAM LITERA
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold uppercase leading-tight sm:text-4xl">
              Pilih kebutuhan belajarmu
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base">
              Pelajari pilihan program untuk masyarakat umum. Katalog dan pendaftaran akan
              dikembangkan bertahap.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <article
              id="pelatihan"
              className="scroll-mt-24 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[16/8] overflow-hidden bg-zinc-200">
                <img
                  src="/images/campus/training-online.jpg"
                  alt="Program pelatihan untuk peserta umum"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <span className="absolute left-4 top-4 rounded-full bg-[#CCFF00] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0A0A0A]">
                  Pelatihan umum
                </span>
              </div>
              <div className="p-5 sm:p-7">
                <h3 className="font-display text-xl font-extrabold uppercase sm:text-2xl">
                  Tambah keterampilan untuk kerja dan usaha
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  Informasi kelas, metode belajar, topik, dan jadwal pelatihan untuk peserta umum
                  akan diumumkan melalui katalog LITERA.
                </p>
                <a
                  href={contactHref('Informasi Pelatihan Umum LITERA')}
                  className="mt-5 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#18181B] underline underline-offset-4 hover:text-[#DC171F]"
                >
                  Tanya tentang pelatihan
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </article>

            <article
              id="sertifikasi"
              className="scroll-mt-24 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[16/8] overflow-hidden bg-zinc-200">
                <img
                  src="/images/campus/lsp-certification.jpg"
                  alt="Asesmen sertifikasi kompetensi"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <span className="absolute left-4 top-4 rounded-full bg-[#18181B] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                  Sertifikasi umum
                </span>
              </div>
              <div className="p-5 sm:p-7">
                <h3 className="font-display text-xl font-extrabold uppercase sm:text-2xl">
                  Kenali jalur sertifikasi kompetensi
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  Skema, persyaratan peserta, dan tahapan asesmen untuk masyarakat umum akan
                  ditampilkan setelah katalog sertifikasi tersedia.
                </p>
                <a
                  href={contactHref('Informasi Sertifikasi Umum LITERA')}
                  className="mt-5 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#18181B] underline underline-offset-4 hover:text-[#DC171F]"
                >
                  Tanya tentang sertifikasi
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="border-t border-zinc-200 bg-white py-10 sm:py-14">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              LANGKAH BERIKUTNYA
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase">
              Butuh informasi sebelum katalog dibuka?
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600">
              Sampaikan minatmu kepada tim STIEPI. Detail jadwal dan pendaftaran akan dikonfirmasi
              langsung.
            </p>
          </div>
          <a
            href={contactHref('Konsultasi Program Umum LITERA')}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#18181B] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-zinc-800"
          >
            Hubungi tim LITERA
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      <footer className="border-t border-zinc-200 bg-[#F7F5F0]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 font-mono text-[9px] uppercase tracking-wider text-zinc-500 sm:px-6 sm:text-[10px]">
          <span>LITERA · Pelatihan &amp; Sertifikasi Umum</span>
          <a href="#top" className="font-bold text-[#18181B] hover:text-[#DC171F]">
            Kembali ke atas ↑
          </a>
        </div>
      </footer>
    </div>
  );
}
