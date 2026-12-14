import { ArrowUpRight, Bookmark, BookOpen, Download, Eye, Lock, Unlock } from 'lucide-react';
import { COVER_STYLES, type UnifiedLibraryBook } from './libraryTypes';

interface LibraryBookCardProps {
  item: UnifiedLibraryBook;
  displayIndex: number;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onSelectBook: (item: UnifiedLibraryBook) => void;
  onOpenFlipbook: (item: UnifiedLibraryBook) => void;
}

export function LibraryBookCard({
  item,
  displayIndex,
  isFavorite,
  onToggleFavorite,
  onSelectBook,
  onOpenFlipbook,
}: LibraryBookCardProps) {
  const isLocked = !item.canRead;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">
      {/* Cover klik membuka Modal Detail ala Kotobee */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelectBook(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectBook(item);
          }
        }}
        className={`relative flex aspect-[4/3] cursor-pointer flex-col justify-between overflow-hidden bg-gradient-to-br p-5 text-white ${COVER_STYLES[item.category]}`}
      >
        <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full border border-white/20" />
        <div className="absolute -right-1 -top-3 h-28 w-28 rounded-full border border-white/20" />

        <div className="relative flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.accessLevel === 'PUBLIC' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#0A0A0A]">
                <Unlock className="h-2.5 w-2.5" /> Umum · Terbuka
              </span>
            ) : isLocked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DC171F] px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                <Lock className="h-2.5 w-2.5" /> {item.prodiLabel ? `Khusus ${item.prodiLabel}` : 'Khusus Mahasiswa'}
              </span>
            ) : item.inMyKrs ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#0A0A0A]">
                Rak Saya · KRS
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                RBV Mahasiswa
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(item.id);
            }}
            aria-label={isFavorite ? `Hapus ${item.title} dari favorit` : `Simpan ${item.title} ke favorit`}
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition cursor-pointer ${
              isFavorite ? 'bg-[#CCFF00] text-[#0A0A0A]' : 'bg-black/30 text-white hover:bg-black/50'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="relative max-w-[18rem]">
          <div className="mb-2 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-white/75">
            <span>{String(displayIndex).padStart(2, '0')}</span>
            {item.kodeMk && <span>• {item.kodeMk}</span>}
          </div>
          <h3 className="font-display text-lg font-extrabold uppercase leading-tight sm:text-xl line-clamp-2">
            {item.title}
          </h3>
          {item.subtitle && (
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-white/75 truncate">
              {item.subtitle}
            </p>
          )}
        </div>

        <div className="relative flex items-center justify-between border-t border-white/25 pt-2 font-mono text-[9px] uppercase tracking-wider text-white/80">
          <span className="truncate">{item.category}</span>
          {item.viewCount > 0 && (
            <span className="inline-flex items-center gap-1 shrink-0">
              <Eye className="h-3 w-3" /> {item.viewCount}
            </span>
          )}
        </div>
      </div>

      {/* Footer Card Action */}
      <div className="flex items-center gap-2 p-4 mt-auto">
        <button
          type="button"
          onClick={() => (isLocked ? onSelectBook(item) : onOpenFlipbook(item))}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            isLocked
              ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              : 'bg-[#18181B] text-white hover:bg-[#DC171F]'
          }`}
        >
          {isLocked ? (
            <>
              <Lock className="h-3.5 w-3.5" />
              <span>Detail &amp; Akses</span>
            </>
          ) : (
            <>
              <BookOpen className="h-3.5 w-3.5" />
              <span>Baca Flipbook</span>
            </>
          )}
        </button>

        {item.accessLevel === 'PUBLIC' && item.href && (
          <>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Baca ${item.title} dalam PDF`}
              title="Buka PDF di tab baru"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 transition-colors hover:bg-[#F7F5F0]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href={item.href}
              download={item.downloadName}
              aria-label={`Unduh ${item.title}`}
              title="Unduh PDF Umum"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 transition-colors hover:bg-[#F7F5F0]"
            >
              <Download className="h-4 w-4" />
            </a>
          </>
        )}
      </div>
    </article>
  );
}
