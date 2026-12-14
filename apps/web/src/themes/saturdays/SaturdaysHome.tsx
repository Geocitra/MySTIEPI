import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LspPosterCard } from '../../components/ui/LspPosterCard';
import {
  ACADEMIC_PROGRAMS,
  CAMPUS_INFO,
  LSP_SCHEMES,
  SANDBOX_VENTURES,
} from '../../data/campusData';
import type { LspCategory, ModalContextData } from '../../types/campus';
import { SaturdaysHomeHero } from './SaturdaysHomeHero';

interface SaturdaysHomeProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

const CATEGORIES: LspCategory[] = [
  'All',
  'Perbankan & Keuangan',
  'Kreatif & F&B',
  'Digital & Tech',
];

export function SaturdaysHome({ onOpenModal }: SaturdaysHomeProps) {
  const [activeCategory, setActiveCategory] = useState<LspCategory>('All');
  const ventures = SANDBOX_VENTURES.slice(0, 4);
  const filteredSchemes =
    activeCategory === 'All'
      ? LSP_SCHEMES
      : LSP_SCHEMES.filter((s) => s.category === activeCategory);

  const communityTiles = [
    { imageUrl: '/images/sandbox-cafe.jpg', tag: '@stiepi.coffeelab', label: 'F&B & Coffee Lab' },
    { imageUrl: '/images/sandbox-distro.jpg', tag: '@stiepi.retail', label: 'Creative Retail' },
    { imageUrl: '/images/space-podcast.jpg', tag: '@stiepi.studio', label: 'Content & Agency' },
    { imageUrl: '/images/campus/activity-penalaran.jpg', tag: '@stie_perbankan', label: 'Sivitas Padang' },
  ];

  return (
    <div className="bg-white text-[#18181B]">
      <SaturdaysHomeHero />

      {/* 2. Clean Horizontal Lookbook Grid */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight uppercase">
              PROYEK DAN USAHA MAHASISWA
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              Jelajahi jalur praktik dan usaha yang dikembangkan mahasiswa STIEPI Padang.
            </p>
          </div>
          <Link
            to="/ecosystem"
            className="text-xs font-bold uppercase tracking-wider underline underline-offset-4 hover:text-zinc-600"
          >
            LIHAT SEMUA ({SANDBOX_VENTURES.length}) PROYEK →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {ventures.map((venture) => (
            <Link key={venture.id} to={`/ecosystem/${venture.id}`} className="group block">
              <div className="bg-[#F7F5F0] overflow-hidden mb-3">
                <img
                  src={venture.imageUrl}
                  alt={venture.imageAlt}
                  className="w-full h-56 object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-sans font-bold text-sm uppercase tracking-wide group-hover:underline">
                  {venture.title}
                </h3>
                <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                  {venture.status}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{venture.tagline}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Student business promo banner */}
      <section className="relative h-[142px] overflow-hidden bg-gradient-to-r from-[#F45100] via-[#FF8216] to-[#FFC526] text-white sm:h-[170px] lg:h-[190px]">
        <img
          src="/images/student-business-products.png"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute right-0 top-0 h-full w-auto max-w-[54%] object-contain object-right sm:max-w-[45%] lg:max-w-[40%]"
        />
        <div className="absolute inset-0 flex items-center">
          <div className="w-full max-w-7xl mx-auto px-6 sm:px-10">
            <div className="relative z-10 w-[58%] sm:w-[48%]">
              <span className="inline-block rounded-full bg-white/20 px-2.5 py-1 font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-white">
                Usaha mahasiswa • STIEPI
              </span>
              <h2 className="mt-1 font-display font-extrabold text-base sm:text-2xl uppercase leading-tight tracking-tight">
                Produk lokal, karya mahasiswa.
              </h2>
              <p className="mt-1 hidden text-[11px] text-white/85 sm:block">
                Ngopi dan pakai produk usaha kampus.
              </p>
              <div className="mt-2 sm:mt-3">
                <Link
                  to="/toko-mahasiswa"
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#18181B] transition-colors hover:bg-[#F4F1EA] sm:px-3.5 sm:py-2 sm:text-xs"
                >
                  Jelajahi <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Full-Bleed Accent Banner + LSP Quick Grid */}
      <section>
        <div className="relative h-[400px] sm:h-[480px] overflow-hidden bg-[#DC171F] text-white">
          <img
            src="/images/saturdays/lsp-card.jpg"
            alt="Kartu Sertifikasi Resmi LSP Terbuka untuk Umum"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="relative z-10 max-w-7xl mx-auto h-full px-6 sm:px-10 pb-12 flex flex-col justify-end">
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl uppercase tracking-tight max-w-3xl">
              OPEN LSP CERTIFICATION: VALIDASI KOMPETENSI UNTUK MAHASISWA &amp; UMUM.
            </h2>
            <div className="mt-3">
              <Link
                to="/lsp"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold uppercase tracking-wider underline underline-offset-4 hover:text-zinc-200"
              >
                CEK SEMUA SKEMA <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-14">
          <div className="flex flex-wrap items-center gap-2 mb-8">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${activeCategory === cat
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F4F1EA] text-zinc-700 hover:bg-zinc-200'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredSchemes.map((scheme) => (
              <LspPosterCard
                key={scheme.id}
                scheme={scheme}
                onOpenModal={onOpenModal}
                variant="editorial"
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Edge-to-Edge 50/50 Split Editorial Banners */}
      <section className="grid grid-cols-1 md:grid-cols-2">
        <Link to="/ecosystem" className="relative h-[420px] sm:h-[500px] overflow-hidden group block">
          <img
            src="/images/saturdays/split-left.jpg"
            alt="Mini Bank dan Laboratorium Perbankan STIEPI"
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <div className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
              MINI BANK &amp; LAB PERBANKAN
            </div>
            <span className="inline-block mt-2 text-xs font-bold uppercase tracking-wider underline underline-offset-4">
              EXPLORE LAB PRAKTIK
            </span>
          </div>
        </Link>

        <Link to="/lsp" className="relative h-[420px] sm:h-[500px] overflow-hidden group block">
          <img
            src="/images/saturdays/split-right.jpg"
            alt="Akademi dan Sertifikasi Profesi BNSP STIEPI"
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <div className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
              PELATIHAN &amp; SERTIFIKASI LSP
            </div>
            <span className="inline-block mt-2 text-xs font-bold uppercase tracking-wider underline underline-offset-4">
              LIHAT SKEMA BNSP
            </span>
          </div>
        </Link>
      </section>

      {/* 5. Clean Academic Overview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {ACADEMIC_PROGRAMS.map((prog) => {
            const prodiImg = prog.name.toLowerCase().includes('akuntansi')
              ? '/images/campus/prodi-akuntansi.jpg'
              : '/images/campus/prodi-manajemen.jpg';
            return (
              <div
                key={prog.id}
                className="bg-[#F7F5F0] rounded-2xl overflow-hidden flex flex-col justify-between border border-zinc-200"
              >
                <div className="aspect-video overflow-hidden bg-zinc-200">
                  <img
                    src={prodiImg}
                    alt={`Program Studi S1 ${prog.name} STIEPI`}
                    loading="lazy"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2">
                      {prog.degree} • {prog.accreditation}
                    </div>
                    <h3 className="font-display font-extrabold text-3xl uppercase mb-2">
                      S1 {prog.name}
                    </h3>
                    <p className="text-sm text-zinc-600 mb-5 leading-relaxed">{prog.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenModal({ intent: 'pmb', subjectTitle: `PMB S1 ${prog.name}` })
                      }
                      className="px-6 py-2.5 rounded-full bg-[#18181B] text-white text-xs font-semibold cursor-pointer hover:bg-zinc-800"
                    >
                      Daftar S1 {prog.name}
                    </button>
                    <Link
                      to={`/prodi/${prog.name.toLowerCase()}`}
                      className="text-xs font-bold uppercase tracking-wider underline underline-offset-4 hover:text-zinc-600"
                    >
                      Detail Kurikulum →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5.5 Portal Layanan Kampus */}
      <section className="max-w-7xl mx-auto px-6 pb-16">
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight uppercase">
                PORTAL LAYANAN KAMPUS
              </h2>
              <p className="text-sm text-zinc-500 mt-1">
                Akses terpadu PMB Online, Pusat Unduh Dokumen Resmi, PPID, dan Verifikasi Sertifikat.
              </p>
            </div>
            <Link
              to="/layanan"
              className="text-xs font-bold uppercase tracking-wider underline underline-offset-4 hover:text-zinc-600"
            >
              BUKA PORTAL LAYANAN →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                code: '01 // PMB ONLINE',
                title: 'Pendaftaran & Lacak Kelulusan',
                desc: 'Daftar S1 Manajemen / Akuntansi, upload berkas, dan cek status seleksi.',
                to: '/pmb',
              },
              {
                code: '02 // DOWNLOAD CENTER',
                title: 'Pusat Unduh Dokumen',
                desc: 'SK Akreditasi, Kalender Akademik, Buku Panduan, Laporan AMI & Keuangan.',
                to: '/unduh',
              },
              {
                code: '03 // PPID & HELPDESK',
                title: 'Informasi Publik & Pengaduan',
                desc: 'Ajukan permohonan informasi PPID atau lacak tiket pengaduan tanpa login.',
                to: '/ppid',
              },
              {
                code: '04 // VENTURE NETWORK',
                title: 'STIEPI Investor Day',
                desc: 'Showcase tenant Business Lab, Pitch Clinic, & Four Future Assets.',
                to: '/investor-day',
              },
              {
                code: '05 // QR VERIFY',
                title: 'Verifikasi Sertifikat Resmi',
                desc: 'Cek keaslian sertifikat kompetensi LSP BNSP & sertifikat seminar.',
                to: '/verify',
              },
            ].map((portal) => (
              <Link
                key={portal.title}
                to={portal.to}
                className="p-6 bg-[#F7F5F0] rounded-2xl hover:bg-[#F4F1EA] transition-colors flex flex-col justify-between gap-4 group"
              >
                <div>
                  <div className="font-mono text-[11px] font-bold text-[#DC171F] mb-2">
                    {portal.code}
                  </div>
                  <h3 className="font-sans font-bold text-base group-hover:underline">
                    {portal.title}
                  </h3>
                  <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">{portal.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider">
                  Akses <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>

      </section>

      {/* 6. 4-Column Edge-to-Edge Community Strip */}
      <section className="pt-4 pb-4">
        <div className="max-w-7xl mx-auto px-6 mb-6 flex items-center justify-between">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight">
            CULTURE POWERED BY CAMPUS
          </h2>
          <span className="font-mono text-xs text-zinc-500 uppercase hidden sm:inline">
            {CAMPUS_INFO.instagram}
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {communityTiles.map((tile) => (
            <div key={tile.tag} className="relative h-72 sm:h-96 overflow-hidden group">
              <img
                src={tile.imageUrl}
                alt={tile.label}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 text-white">
                <div className="font-mono text-xs font-bold">{tile.tag}</div>
                <div className="text-[11px] text-white/80">{tile.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
