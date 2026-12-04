import { ArrowUpRight } from 'lucide-react';
import { SandboxSection } from '../components/sections/SandboxSection';
import { SpacesSection } from '../components/sections/SpacesSection';
import { BrutalButton } from '../components/ui/BrutalButton';
import { INCUBATION_PHASES } from '../data/campusData';
import type { ModalContextData } from '../types/campus';
import { ACCENT_STYLES } from '../utils/accentStyles';

interface EcosystemPageProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function EcosystemPage({ onOpenModal }: EcosystemPageProps) {
  return (
    <>
      <section className="py-14 sm:py-20 bg-[#F3F1EC] border-b-3 border-[#0A0A0A] brutal-grid-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <span className="inline-block font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-3 py-1 mb-4">
            ECOSYSTEM // PROJECT LAB &amp; SPACES
          </span>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase leading-none mb-4">
            APA YANG{' '}
            <span className="bg-[#CCFF00] px-2 border-3 border-[#0A0A0A]">DIKERJAKAN</span>{' '}
            &amp; DI MANA{' '}
            <span className="bg-[#FF4D00] text-white px-2 border-3 border-[#0A0A0A]">
              BERKARYA.
            </span>
          </h1>
          <p className="text-base sm:text-xl max-w-3xl leading-relaxed mb-10">
            Satu ekosistem terpadu di STIEPI Padang: mulai dari alur inkubasi bisnis 4 fase, 6 jalur proyek bisnis nyata, hingga fasilitas fisik kampus yang mendukung kolaborasi mahasiswa dan peserta umum.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {INCUBATION_PHASES.map((phase) => {
              const style = ACCENT_STYLES[phase.accent];
              return (
                <div
                  key={phase.step}
                  className="bg-white border-3 border-[#0A0A0A] brutal-shadow flex flex-col justify-between overflow-hidden group"
                >
                  <div>
                    <div className="relative h-36 border-b-3 border-[#0A0A0A] overflow-hidden bg-[#0A0A0A]">
                      <img
                        src={phase.imageUrl}
                        alt={phase.imageAlt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span
                        className={`absolute top-2.5 left-2.5 inline-block font-mono text-[11px] font-bold uppercase px-2.5 py-1 border-2 border-[#0A0A0A] ${style.badge}`}
                      >
                        {phase.step}
                      </span>
                    </div>
                    <div className="p-5">
                      <h2 className="font-display font-extrabold text-lg uppercase mb-2">
                        {phase.title}
                      </h2>
                      <p className="text-sm text-[#0A0A0A]/85 leading-relaxed">
                        {phase.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <SandboxSection onOpenModal={onOpenModal} />
      <SpacesSection onOpenModal={onOpenModal} />

      <section className="py-14 bg-[#CCFF00] border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl uppercase">
              PUNYA IDE BISNIS ATAU INGIN KUNJUNGI FASILITAS?
            </h2>
            <p className="font-mono text-xs sm:text-sm mt-2">
              Ajukan konsep proyekmu atau jadwalkan kunjungan ke ekosistem STIEPI Padang.
            </p>
          </div>
          <BrutalButton
            variant="dark"
            size="lg"
            onClick={() =>
              onOpenModal({ intent: 'visit', subjectTitle: 'Pengajuan Proyek / Kunjungan Ekosistem' })
            }
          >
            AJUKAN SEKARANG
            <ArrowUpRight className="w-5 h-5" />
          </BrutalButton>
        </div>
      </section>
    </>
  );
}
