import { ArrowUpRight, Award, Briefcase, GraduationCap, Handshake, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CAMPUS_INFO, SANDBOX_VENTURES } from '../data/campusData';
import type { ModalContextData } from '../types/campus';

interface InvestorDayPageProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

const FOUR_FUTURE_ASSETS = [
  {
    icon: GraduationCap,
    num: 'ASSET 01',
    title: 'Academic Degree (S1)',
    desc: 'Ijazah resmi S1 Manajemen atau S1 Akuntansi terakreditasi LAMEMBA dengan transkrip LKAM immutable.',
  },
  {
    icon: Award,
    num: 'ASSET 02',
    title: 'Professional Credentials',
    desc: 'Syarat minimal 2 sertifikat terverifikasi (BNSP / LSP / Industry Vendor) untuk kesiapan kerja.',
  },
  {
    icon: Briefcase,
    num: 'ASSET 03',
    title: 'Business Experience',
    desc: 'Portofolio riil membangun dan mengelola tenant kios 2×2m di STIEPI Business Lab & Culture District.',
  },
  {
    icon: Handshake,
    num: 'ASSET 04',
    title: 'Investor & Business Network',
    desc: 'Akses langsung ke mentor perbankan (ekosistem Bank Nagari), partner industri, dan panel Investor Day.',
  },
];

const INVESTOR_DAY_STAGES = [
  {
    step: 'TAHAP 01',
    title: 'Pitch Clinic & Validasi Bisnis',
    desc: 'Tim mahasiswa tenant Business Lab memvalidasi model bisnis, HPP, dan unit economics bersama mentor.',
  },
  {
    step: 'TAHAP 02',
    title: 'Kurasi Deck & Laporan Arus Kas',
    desc: 'Review pembukuan penjualan riil, margin laba, dan proyeksi cashflow sebelum masuk panggung demo.',
  },
  {
    step: 'TAHAP 03',
    title: 'Investor Day (Demo Day)',
    desc: 'Presentasi langsung tiap semester di hadapan panel investor, praktisi Bank Nagari, dan mitra UMKM.',
  },
  {
    step: 'TAHAP 04',
    title: 'Business Matching & Growth Partner',
    desc: 'Kemitraan modal, ekspansi outlet Culture District (20 kios), serta skema referral Growth Partner 5%.',
  },
];

export function InvestorDayPage({ onOpenModal }: InvestorDayPageProps) {
  return (
    <div className="bg-white text-[#18181B]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#18181B] text-white border-b border-zinc-200">
        <img
          src="/images/banners/investor-day-hero.jpg"
          alt="STIEPI Investor Day dan Venture Network"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/25" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 sm:py-28">
          <div className="inline-flex items-center gap-2 bg-[#DC171F] text-white font-mono text-xs font-bold uppercase tracking-[0.2em] px-3.5 py-1.5 mb-4">
            <Sparkles className="w-3.5 h-3.5" /> PILAR IV STIEPI 2.0 // VENTURE NETWORK
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight leading-[0.98] max-w-4xl">
            STIEPI INVESTOR DAY &amp; BUSINESS MATCHING
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl mt-4 leading-relaxed">
            Puncak inkubasi semesteran tempat tenant mahasiswa STIEPI Business Lab melakukan
            pitching bisnis riil di hadapan mentor perbankan, mitra Bank Nagari, dan investor
            regional Sumatera.
          </p>
          <div className="flex flex-wrap gap-3 mt-8">
            <button
              type="button"
              onClick={() =>
                onOpenModal({
                  intent: 'visit',
                  subjectTitle: 'Registrasi Investor Day / Pitching Tenant',
                })
              }
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#18181B] text-xs font-semibold uppercase tracking-wider hover:bg-[#F4F1EA] cursor-pointer"
            >
              Daftar Hadir / Pitching <ArrowUpRight className="w-4 h-4" />
            </button>
            <Link
              to="/ecosystem"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/70 text-white text-xs font-semibold uppercase tracking-wider hover:bg-white/15"
            >
              Lihat 6 Tenant Business Lab
            </Link>
          </div>
        </div>
      </section>

      {/* Four Future Assets */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-b border-zinc-200">
        <div className="max-w-2xl mb-10">
          <div className="font-mono text-xs font-bold text-[#DC171F] uppercase mb-2">
            KOMITMEN LULUSAN STIEPI 2.0
          </div>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight">
            FOUR FUTURE ASSETS MAHASISWA
          </h2>
          <p className="text-sm text-zinc-600 mt-2">
            Setiap mahasiswa STIEPI tidak hanya lulus membawa ijazah, tetapi empat aset karier dan
            bisnis yang terukur.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FOUR_FUTURE_ASSETS.map((asset) => {
            const Icon = asset.icon;
            return (
              <div key={asset.num} className="p-6 bg-[#F7F5F0] rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-[#DC171F]">{asset.num}</span>
                  <Icon className="w-5 h-5 text-[#18181B]" />
                </div>
                <h3 className="font-sans font-bold text-lg">{asset.title}</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">{asset.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Alur Investor Day */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-b border-zinc-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display font-extrabold text-3xl uppercase tracking-tight">
              ALUR PROGRAM MENUJU INVESTOR DAY
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              Dari inkubasi kios 2×2m di Creative Hub &amp; Culture District hingga meja investor.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500 uppercase">
            {CAMPUS_INFO.shortName} VENTURE NETWORK
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {INVESTOR_DAY_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="p-6 rounded-2xl border border-zinc-200 bg-white space-y-2"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F4F1EA] font-mono text-[11px] font-bold text-[#18181B]">
                {stage.step}
              </span>
              <h3 className="font-sans font-bold text-base pt-1">{stage.title}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">{stage.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Showcase Tenant Siap Pitching */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display font-extrabold text-3xl uppercase tracking-tight">
              SHOWCASE TENANT BUSINESS LAB
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              Contoh unit usaha mahasiswa yang aktif beroperasi di ekosistem STIEPI Padang.
            </p>
          </div>
          <Link
            to="/ecosystem"
            className="text-xs font-bold uppercase tracking-wider underline underline-offset-4"
          >
            LIHAT SEMUA TRACK →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SANDBOX_VENTURES.slice(0, 3).map((v) => (
            <Link
              key={v.id}
              to={`/ecosystem/${v.id}`}
              className="group bg-[#F7F5F0] rounded-2xl overflow-hidden border border-zinc-200 flex flex-col justify-between"
            >
              <div className="h-52 overflow-hidden">
                <img
                  src={v.imageUrl}
                  alt={v.imageAlt}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-6 space-y-2">
                <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500">
                  <span className="text-[#DC171F] font-bold">{v.code}</span>
                  <span>{v.status}</span>
                </div>
                <h3 className="font-sans font-bold text-lg group-hover:underline">{v.title}</h3>
                <p className="text-xs text-zinc-600 line-clamp-2">{v.tagline}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
