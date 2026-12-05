import { motion } from 'framer-motion';
import { ArrowUpRight, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SANDBOX_VENTURES } from '../../data/campusData';
import type { ModalContextData } from '../../types/campus';
import { ACCENT_STYLES } from '../../utils/accentStyles';
import { BrutalButton } from '../ui/BrutalButton';

interface SandboxSectionProps {
  onOpenModal: (ctx: ModalContextData) => void;
  limit?: number;
}

export function SandboxSection({ onOpenModal, limit }: SandboxSectionProps) {
  const ventures = limit ? SANDBOX_VENTURES.slice(0, limit) : SANDBOX_VENTURES;

  return (
    <section id="sandbox" className="py-16 sm:py-24 bg-[#0A0A0A] text-[#F3F1EC] border-b-3 border-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase bg-[#CCFF00] text-[#0A0A0A] px-2.5 py-1 mb-3 border-2 border-[#CCFF00]">
              <Flame className="w-3.5 h-3.5" />
              02 // PROJECT-BASED SANDBOX
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase leading-none">
              BUKAN SEKADAR TEORI.
              <br />
              <span className="text-[#CCFF00]">INI EKOSISTEM BISNIS NYATA.</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-3">
            {limit && (
              <Link to="/ecosystem">
                <BrutalButton variant="lime" size="md">
                  LIHAT SEMUA ({SANDBOX_VENTURES.length}) TRACK
                  <ArrowUpRight className="w-4 h-4" />
                </BrutalButton>
              </Link>
            )}
            <BrutalButton
              variant="orange"
              size="md"
              onClick={() =>
                onOpenModal({ intent: 'visit', subjectTitle: 'Pitch Ide Project / Kolaborasi' })
              }
            >
              AJUKAN IDE PROJECT
              <ArrowUpRight className="w-4 h-4" />
            </BrutalButton>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ventures.map((venture, idx) => {
            const style = ACCENT_STYLES[venture.accent];
            return (
              <motion.article
                key={venture.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.07 }}
                whileHover={{ x: -3, y: -3 }}
                className="bg-[#F3F1EC] text-[#0A0A0A] border-3 border-[#F3F1EC] flex flex-col justify-between shadow-[6px_6px_0px_#CCFF00] overflow-hidden group"
              >
                <div>
                  <div className="relative h-52 sm:h-56 border-b-3 border-[#0A0A0A] overflow-hidden bg-[#0A0A0A]">
                    <img
                      src={venture.imageUrl}
                      alt={venture.imageAlt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 bg-[#0A0A0A] text-[#F3F1EC] font-mono text-[11px] font-bold uppercase px-2.5 py-1 border border-[#F3F1EC]">
                      {venture.code}
                    </span>
                    <span
                      className={`absolute top-3 right-3 font-mono text-[11px] font-bold uppercase px-2.5 py-1 border-2 border-[#0A0A0A] ${style.badge}`}
                    >
                      {venture.status}
                    </span>
                  </div>

                  <div className="p-6 sm:p-7 pb-0">
                    <Link to={`/ecosystem/${venture.id}`} className="group/title block">
                      <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase leading-tight mb-2 group-hover/title:text-[#DC171F] transition-colors">
                        {venture.title}
                      </h3>
                    </Link>
                    <p className="font-mono text-xs sm:text-sm font-bold text-[#FF4D00] mb-3">
                      {venture.tagline}
                    </p>
                    <p className="text-sm sm:text-base leading-relaxed text-[#0A0A0A]/85 mb-5">
                      {venture.description}
                    </p>
                  </div>
                </div>

                <div className="p-6 sm:p-7 pt-0">
                  <div className="flex flex-wrap gap-2 mb-4">
                    {venture.skillsLearned.map((skill) => (
                      <span
                        key={skill}
                        className="font-mono text-[11px] font-bold uppercase bg-white border-2 border-[#0A0A0A] px-2.5 py-1"
                      >
                        #{skill}
                      </span>
                    ))}
                  </div>
                  <div className="pt-3 border-t-2 border-[#0A0A0A] flex items-center justify-between font-mono text-xs font-bold uppercase">
                    <span>{venture.metricsLabel}</span>
                    <Link
                      to={`/ecosystem/${venture.id}`}
                      className="inline-flex items-center gap-1 underline decoration-2 hover:text-[#DC171F]"
                    >
                      LIHAT DETAIL PROYEK <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
