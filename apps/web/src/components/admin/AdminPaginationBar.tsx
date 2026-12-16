import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AdminPaginationBarProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}

export function AdminPaginationBar({
  page,
  pageSize,
  totalItems,
  onPageChange,
}: AdminPaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  if (totalItems <= pageSize) return null;

  return (
    <div className="pt-3 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="font-mono text-[11px] text-zinc-500">
        Menampilkan <strong>{start}–{end}</strong> dari <strong>{totalItems}</strong> data
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-300 bg-white text-[11px] font-mono font-bold uppercase disabled:opacity-40 hover:bg-zinc-100 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </button>
        <span className="px-2.5 font-mono text-[11px] font-bold text-[#18181B]">
          {safePage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-300 bg-white text-[11px] font-mono font-bold uppercase disabled:opacity-40 hover:bg-zinc-100 cursor-pointer disabled:cursor-not-allowed"
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
