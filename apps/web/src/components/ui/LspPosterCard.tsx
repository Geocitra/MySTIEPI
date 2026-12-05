import { motion } from 'framer-motion';
import { ArrowUpRight, CalendarClock, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { LspScheme, ModalContextData } from '../../types/campus';
import { ACCENT_STYLES } from '../../utils/accentStyles';

interface LspPosterCardProps {
  scheme: LspScheme;
  onOpenModal: (ctx: ModalContextData) => void;
  variant?: 'editorial' | 'brutal';
}

export function LspPosterCard({
  scheme,
  onOpenModal,
  variant = 'editorial',
}: LspPosterCardProps) {
  const style = ACCENT_STYLES[scheme.accent];
  const isBrutal = variant === 'brutal';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={
        isBrutal
          ? 'group bg-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow overflow-hidden flex flex-col justify-between'
          : 'group bg-[#F7F5F0] rounded-2xl overflow-hidden border border-zinc-200/80 hover:shadow-lg transition-shadow flex flex-col justify-between'
      }
    >
      {/* Top Poster Visual Hook (3:4 Portrait Poster Ratio) */}
      <div className="relative aspect-[3/4] overflow-hidden bg-zinc-900">
        <Link to={`/lsp/${scheme.id}`} className="block w-full h-full">
          <img
            src={scheme.imageUrl}
            alt={scheme.imageAlt}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* High-contrast gradient scrim for WCAG AA legibility */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/45" />

        {/* Top Floating Credibility & Audience Badges */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider bg-black/75 backdrop-blur-sm text-white px-2.5 py-1 rounded-full border border-white/20">
            {scheme.code}
          </span>
          <span
            className={
              isBrutal
                ? `font-mono text-[10px] font-bold uppercase px-2.5 py-1 border-2 border-[#0A0A0A] ${style.badge}`
                : 'font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-white/95 text-[#DC171F] shadow-sm'
            }
          >
            {scheme.audience}
          </span>
        </div>

        {/* Bottom Poster Headline & Scarcity Signal */}
        <div className="absolute bottom-3.5 left-4 right-4 text-white">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-white/80 mb-1">
            {scheme.category} • {scheme.duration}
          </div>
          <Link to={`/lsp/${scheme.id}`} className="block group/title">
            <h3 className="font-display font-bold text-lg sm:text-xl leading-snug text-white group-hover/title:underline line-clamp-2">
              {scheme.title}
            </h3>
          </Link>
          <div className="inline-flex items-center gap-1.5 mt-2 bg-white/15 backdrop-blur-sm border border-white/25 text-white font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full">
            <CalendarClock className="w-3 h-3 shrink-0" />
            <span>{scheme.nextBatch}</span>
          </div>
        </div>
      </div>

      {/* Compact Body & Aligned CTA */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <ul className="space-y-1.5">
          {scheme.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2 text-xs text-zinc-700">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#DC171F]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div
          className={
            isBrutal
              ? 'flex items-center gap-3 pt-3 border-t-2 border-[#0A0A0A]/15'
              : 'flex items-center gap-3 pt-3 border-t border-zinc-200'
          }
        >
          <Link
            to={`/lsp/${scheme.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-800 underline underline-offset-4 hover:text-[#DC171F]"
          >
            <span>Detail</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() =>
              onOpenModal({
                intent: 'lsp',
                subjectTitle: `${scheme.code} — ${scheme.title}`,
              })
            }
            className="ml-auto px-4 py-1.5 rounded-full bg-[#18181B] text-white text-xs font-semibold cursor-pointer hover:bg-zinc-800 transition-colors"
          >
            Daftar
          </button>
        </div>
      </div>
    </motion.article>
  );
}
