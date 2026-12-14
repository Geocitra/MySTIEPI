import { ChevronLeft, ChevronRight, Layers } from 'lucide-react';

interface FlipbookControlsBarProps {
  nightMode: boolean;
  currentPage: number;
  numPages: number;
  pageInput: string;
  onPageInputChange: (val: string) => void;
  onJumpPage: (page: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onTogglePageList: () => void;
}

export function FlipbookControlsBar({
  nightMode,
  currentPage,
  numPages,
  pageInput,
  onPageInputChange,
  onJumpPage,
  onPrev,
  onNext,
  onTogglePageList,
}: FlipbookControlsBarProps) {
  return (
    <div className="pb-4 pt-2 flex justify-center shrink-0 px-3">
      <div
        className={`flex flex-wrap items-center justify-center gap-2 rounded-full border px-4 py-2 shadow-lg ${
          nightMode
            ? 'border-zinc-700 bg-zinc-900 text-white'
            : 'border-zinc-300 bg-white text-[#18181B]'
        }`}
      >
        <button
          type="button"
          onClick={onTogglePageList}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-bold uppercase hover:bg-zinc-500/15 cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5" /> Daftar Hal
        </button>

        <span className="h-4 w-px bg-zinc-300/60" />

        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={onPrev}
          aria-label="Halaman sebelumnya"
          className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-white disabled:opacity-35 cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onJumpPage(Number(pageInput) || 1);
          }}
          className="flex items-center gap-1.5 font-mono text-xs"
        >
          <input
            type="number"
            min={1}
            max={Math.max(1, numPages)}
            value={pageInput}
            onChange={(e) => onPageInputChange(e.target.value)}
            aria-label="Nomor halaman flipbook"
            className={`w-14 rounded-full border px-2.5 py-1 text-center text-xs font-bold ${
              nightMode
                ? 'border-zinc-600 bg-zinc-800 text-white'
                : 'border-zinc-300 bg-[#F7F5F0] text-[#18181B]'
            }`}
          />
          <span className="text-zinc-500">/ {numPages || 1}</span>
        </form>

        <button
          type="button"
          disabled={numPages > 0 && currentPage >= numPages}
          onClick={onNext}
          aria-label="Halaman berikutnya"
          className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-white disabled:opacity-35 cursor-pointer"
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
