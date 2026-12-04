import { motion } from 'framer-motion';
import { Clock, MapPin } from 'lucide-react';
import { CAMPUS_SPACES } from '../../data/campusData';
import type { ModalContextData } from '../../types/campus';
import { ACCENT_STYLES } from '../../utils/accentStyles';
import { BrutalButton } from '../ui/BrutalButton';

interface SpacesSectionProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function SpacesSection({ onOpenModal }: SpacesSectionProps) {
  return (
    <section id="spaces" className="py-16 sm:py-24 bg-[#F3F1EC] border-b-3 border-[#0A0A0A] brutal-grid-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-block font-mono text-xs font-bold uppercase bg-[#FF4D00] text-white px-2.5 py-1 mb-3 border-2 border-[#0A0A0A]">
              03 // THE PLAYGROUND &amp; FACILITIES
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase leading-none">
              FASILITAS UNTUK{' '}
              <span className="bg-[#CCFF00] px-2 border-2 border-[#0A0A0A]">
                KOLABORASI &amp; EKSEKUSI.
              </span>
            </h2>
          </div>
          <p className="font-mono text-xs sm:text-sm max-w-sm bg-white border-2 border-[#0A0A0A] p-3 brutal-shadow-sm">
            Lebih dari sekadar ruang kelas. Setiap sudut dirancang untuk kolaborasi bisnis, produksi konten, dan uji kompetensi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {CAMPUS_SPACES.map((space, idx) => {
            const style = ACCENT_STYLES[space.accent];
            const spanClass = space.featured ? 'md:col-span-7' : 'md:col-span-5';
            const altSpanClass = idx === 2 ? 'md:col-span-5' : idx === 3 ? 'md:col-span-7' : spanClass;

            return (
              <motion.article
                key={space.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className={`${altSpanClass} bg-white border-3 border-[#0A0A0A] brutal-shadow flex flex-col justify-between overflow-hidden group`}
              >
                <div>
                  <div className="relative h-48 sm:h-52 border-b-3 border-[#0A0A0A] overflow-hidden bg-[#0A0A0A]">
                    <img
                      src={space.imageUrl}
                      alt={space.imageAlt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span
                      className={`absolute top-3 left-3 font-mono text-xs font-bold uppercase px-2.5 py-1 border-2 border-[#0A0A0A] ${style.badge}`}
                    >
                      {space.vibe}
                    </span>
                  </div>

                  <div className="p-6 pb-0">
                    <div className="flex items-center gap-1 font-mono text-xs font-bold uppercase text-[#0A0A0A]/75 mb-2">
                      <MapPin className="w-3.5 h-3.5" />
                      {space.zone}
                    </div>

                    <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase mb-3">
                      {space.name}
                    </h3>
                    <p className="text-sm sm:text-base leading-relaxed text-[#0A0A0A]/85 mb-6">
                      {space.description}
                    </p>
                  </div>
                </div>

                <div className="p-6 pt-4 border-t-2 border-[#0A0A0A] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 font-mono text-xs font-bold uppercase">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {space.openHours}
                    </span>
                    <span className="bg-[#0A0A0A] text-[#F3F1EC] px-2 py-0.5">
                      {space.access}
                    </span>
                  </div>

                  <BrutalButton
                    variant="paper"
                    size="sm"
                    onClick={() =>
                      onOpenModal({ intent: 'visit', subjectTitle: `Visit Space: ${space.name}` })
                    }
                  >
                    BOOK / VISIT
                  </BrutalButton>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
