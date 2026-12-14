import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CAMPUS_INFO } from '../../data/campusData';

const HERO_VIDEOS = [
  '/video/Students_walking_on_university_c…_7b769b3c_1080p.mp4',
  '/video/Four_sy_569c6b4e_1080p.mp4',
  '/video/Graduates_celebrating_at_univers…_cb1b257b_1080p.mp4',
] as const;

const CAMPUS_BENEFITS = [
  {
    number: '01',
    title: 'Program S1',
    description: 'Pelajari program Manajemen dan Akuntansi, kurikulum, serta gelar yang dituju.',
    action: 'Lihat program',
    to: '/academics',
  },
  {
    number: '02',
    title: 'Praktik bisnis',
    description: 'Jelajahi jalur proyek dan tenant mahasiswa di Business Lab.',
    action: 'Jelajahi proyek',
    to: '/ecosystem',
  },
  {
    number: '03',
    title: 'Pelatihan dan LSP',
    description:
      'Pilih pelatihan online atau offline. Sertifikasi LSP memiliki proses uji kompetensi tersendiri.',
    action: 'Lihat pelatihan dan LSP',
    to: '/lsp',
  },
  {
    number: '04',
    title: 'Investor Day',
    description: 'Tenant Business Lab mempresentasikan usaha di hadapan mentor dan mitra industri.',
    action: 'Kenali Investor Day',
    to: '/investor-day',
  },
] as const;

export function SaturdaysHomeHero() {
  const [activeHeroVideo, setActiveHeroVideo] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  return (
    <>
      <section className="relative min-h-[72vh] sm:min-h-[80vh] overflow-hidden bg-[#F7F5F0]">
        <h1 className="sr-only">{CAMPUS_INFO.officialName} — Your Future Starts Here</h1>
        {prefersReducedMotion ? (
          <img
            src="/images/saturdays/hero.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center brightness-105 contrast-105"
          />
        ) : (
          <AnimatePresence initial={false}>
            <motion.video
              key={HERO_VIDEOS[activeHeroVideo]}
              src={HERO_VIDEOS[activeHeroVideo]}
              autoPlay
              muted
              playsInline
              preload="auto"
              poster="/images/saturdays/hero.jpg"
              aria-hidden="true"
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: 'easeInOut' }}
              onEnded={() =>
                setActiveHeroVideo((index) => (index + 1) % HERO_VIDEOS.length)
              }
              className="absolute inset-0 h-full w-full object-cover object-center brightness-105 contrast-105"
            />
          </AnimatePresence>
        )}
      </section>

      <section
        aria-label="Keunggulan kuliah di STIEPI"
        className="relative z-20 mt-8 pb-2 sm:mt-10"
      >
        <div className="mx-4 grid grid-cols-2 overflow-hidden bg-[#DC171F] text-white shadow-[0_12px_30px_rgba(24,24,27,0.14)] sm:mx-6 md:grid-cols-4 lg:mx-auto lg:max-w-7xl">
          {CAMPUS_BENEFITS.map((benefit, index) => (
            <Link
              key={benefit.number}
              to={benefit.to}
              aria-label={benefit.action}
              className={[
                'relative flex min-h-[112px] flex-col justify-center px-5 py-5 transition-colors hover:bg-white/10 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white sm:min-h-[124px] sm:px-7 sm:py-6',
                index % 2 === 0 ? 'border-r border-white/20' : '',
                index < 2 ? 'border-b border-white/20 md:border-b-0' : '',
                index < 3 ? 'md:border-r md:border-white/20' : 'md:border-r-0',
              ].join(' ')}
            >
              <span className="font-display text-3xl font-bold leading-none tracking-tight sm:text-4xl">
                {benefit.number}
              </span>
              <h3 className="mt-2 max-w-[220px] text-[11px] font-bold leading-snug text-white sm:text-xs">
                {benefit.title}
              </h3>
              <p className="mt-1 max-w-[240px] text-[10px] leading-relaxed text-white/80 sm:text-[11px]">
                {benefit.description}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
