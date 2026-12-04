import { AnimatePresence, motion } from 'framer-motion';
import { Award, Users } from 'lucide-react';
import { useState } from 'react';
import { LSP_SCHEMES } from '../../data/campusData';
import type { LspCategory, ModalContextData } from '../../types/campus';
import { BrutalButton } from '../ui/BrutalButton';
import { LspPosterCard } from '../ui/LspPosterCard';

interface LspHubSectionProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

const CATEGORIES: LspCategory[] = [
  'All',
  'Perbankan & Keuangan',
  'Kreatif & F&B',
  'Digital & Tech',
];

export function LspHubSection({ onOpenModal }: LspHubSectionProps) {
  const [activeCategory, setActiveCategory] = useState<LspCategory>('All');

  const filteredSchemes =
    activeCategory === 'All'
      ? LSP_SCHEMES
      : LSP_SCHEMES.filter((scheme) => scheme.category === activeCategory);

  return (
    <section id="lsp" className="py-16 sm:py-24 bg-[#CCFF00] border-b-3 border-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-[#0A0A0A] text-[#F3F1EC] border-3 border-[#0A0A0A] p-6 sm:p-8 mb-10 brutal-shadow">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase bg-[#CCFF00] text-[#0A0A0A] px-2.5 py-1">
                  <Award className="w-3.5 h-3.5" />
                  04 // LEMBAGA PELATIHAN &amp; SERTIFIKASI LSP
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase bg-[#FF2E93] text-white px-2.5 py-1">
                  <Users className="w-3.5 h-3.5" />
                  FOKUS MAHASISWA STIEPI • PELATIHAN → LSP
                </span>
              </div>
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase leading-none">
                PELATIHAN ONLINE &amp; OFFLINE MENUJU{' '}
                <span className="text-[#CCFF00]">SERTIFIKASI LSP.</span>
              </h2>
              <p className="text-sm sm:text-base text-[#F3F1EC]/85 mt-3 max-w-3xl">
                STIEPI memisahkan fungsi <strong>Lembaga Pelatihan</strong> (pembekalan praktik Online maupun tatap muka Offline di Mini Bank &amp; Business Lab) dari <strong>LSP (Lembaga Sertifikasi Profesi)</strong>. Mahasiswa wajib menyelesaikan pelatihan terlebih dahulu sebelum mengikuti uji kompetensi BNSP, sedangkan peserta umum diarahkan ke portal pelatihan umum eksternal.
              </p>
            </div>

            <BrutalButton
              variant="lime"
              size="lg"
              onClick={() =>
                onOpenModal({ intent: 'lsp', subjectTitle: 'Konsultasi Pelatihan & Sertifikasi LSP' })
              }
              className="shrink-0"
            >
              KONSULTASI PELATIHAN &amp; LSP
            </BrutalButton>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2.5 mb-8" role="tablist" aria-label="Filter Skema LSP">
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(category)}
                className={`px-4 py-2.5 border-2 border-[#0A0A0A] font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0A0A0A] text-[#CCFF00] translate-x-[2px] translate-y-[2px]'
                    : 'bg-[#F3F1EC] text-[#0A0A0A] brutal-shadow-sm hover:bg-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Filtered LSP Poster Cards */}
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredSchemes.map((scheme) => (
              <LspPosterCard
                key={scheme.id}
                scheme={scheme}
                onOpenModal={onOpenModal}
                variant="brutal"
              />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
