import { motion } from 'framer-motion';
import { ArrowUpRight, GraduationCap } from 'lucide-react';
import { ACADEMIC_PROGRAMS } from '../../data/campusData';
import type { ModalContextData } from '../../types/campus';
import { ACCENT_STYLES } from '../../utils/accentStyles';
import { BrutalButton } from '../ui/BrutalButton';

interface ProgramsSectionProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function ProgramsSection({ onOpenModal }: ProgramsSectionProps) {
  return (
    <section id="programs" className="py-16 sm:py-24 bg-[#F3F1EC] border-b-3 border-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase bg-[#DC171F] text-white px-2.5 py-1 mb-3 border-2 border-[#0A0A0A]">
              <GraduationCap className="w-3.5 h-3.5" />
              05 // LEGIT S1 TRACKS
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase leading-none">
              PROGRAM S1 TETAP{' '}
              <span className="bg-[#CCFF00] px-2 border-2 border-[#0A0A0A]">
                SOLID &amp; TERAKREDITASI.
              </span>
            </h2>
          </div>

          <div className="bg-white border-2 border-[#0A0A0A] px-4 py-3 brutal-shadow-sm font-mono text-xs font-bold uppercase">
            BEASISWA TERSEDIA: <span className="text-[#FF4D00]">KIP KULIAH &amp; BEASISWA YAYASAN</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {ACADEMIC_PROGRAMS.map((program, idx) => {
            const style = ACCENT_STYLES[program.accent];
            return (
              <motion.article
                key={program.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: idx * 0.1 }}
                className="bg-white border-3 border-[#0A0A0A] brutal-shadow-lg p-6 sm:p-8 flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] overflow-hidden border-2 border-[#0A0A0A] mb-5 bg-zinc-100">
                    <img
                      src={program.imageUrl}
                      alt={program.imageAlt}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <span className="font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#F3F1EC] px-2.5 py-1">
                      {program.degree}
                    </span>
                    <span
                      className={`font-mono text-xs font-bold uppercase px-2.5 py-1 border-2 border-[#0A0A0A] ${style.badge}`}
                    >
                      {program.accreditation}
                    </span>
                  </div>

                  <h3 className="font-display font-extrabold text-3xl sm:text-4xl uppercase mb-2">
                    S1 {program.name}
                  </h3>
                  <p className="font-mono text-xs sm:text-sm font-bold text-[#DC171F] mb-3">
                    {program.headline}
                  </p>
                  <p className="text-sm sm:text-base leading-relaxed text-[#0A0A0A]/85 mb-6">
                    {program.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div className="bg-[#F3F1EC] border-2 border-[#0A0A0A] p-4">
                      <div className="font-mono text-[11px] font-bold uppercase mb-2 text-[#FF4D00]">
                        FOKUS / TRACKS
                      </div>
                      <ul className="space-y-1.5 text-sm font-semibold">
                        {program.tracks.map((track) => (
                          <li key={track}>• {track}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-[#F3F1EC] border-2 border-[#0A0A0A] p-4">
                      <div className="font-mono text-[11px] font-bold uppercase mb-2 text-[#DC171F]">
                        CAREER OUTPUTS
                      </div>
                      <ul className="space-y-1.5 text-sm font-semibold">
                        {program.careerOutputs.map((out) => (
                          <li key={out}>→ {out}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <BrutalButton
                  variant={program.accent}
                  size="md"
                  className="w-full"
                  onClick={() =>
                    onOpenModal({
                      intent: 'pmb',
                      subjectTitle: `PMB S1 ${program.name}`,
                    })
                  }
                >
                  DAFTAR S1 {program.name}
                  <ArrowUpRight className="w-4 h-4" />
                </BrutalButton>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
