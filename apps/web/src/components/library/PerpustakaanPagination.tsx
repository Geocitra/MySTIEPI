import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PerpustakaanPaginationProps {
  currentPage: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}

export function PerpustakaanPagination({
  currentPage,
  totalPages,
  onPrev,
  onNext,
}: PerpustakaanPaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-8 flex items-center justify-between border-t border-zinc-200 pt-5">
      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 sm:text-xs">
        Halaman {currentPage} dari {totalPages}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={onPrev}
          className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Sebelumnya
        </button>
        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={onNext}
          className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          Berikutnya
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
