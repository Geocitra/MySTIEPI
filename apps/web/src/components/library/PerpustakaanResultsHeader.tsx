import { LayoutGrid, Table2 } from 'lucide-react';
import type { LibraryAccessFilter } from './libraryTypes';

interface PerpustakaanResultsHeaderProps {
  totalCount: number;
  accessFilter: LibraryAccessFilter;
  viewMode: 'grid' | 'table';
  onViewModeChange: (mode: 'grid' | 'table') => void;
}

export function PerpustakaanResultsHeader({
  totalCount,
  accessFilter,
  viewMode,
  onViewModeChange,
}: PerpustakaanResultsHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500 sm:text-xs">
        {totalCount} bacaan ditemukan
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 sm:text-xs">
          {accessFilter === 'PUBLIC'
            ? 'Menampilkan Perpustakaan Umum · Terbuka Tanpa Login'
            : accessFilter === 'MAHASISWA'
              ? 'Menampilkan Materi Kuliah RBV · Khusus Mahasiswa'
              : 'Menampilkan Koleksi Umum & Materi Mahasiswa'}
        </p>
        <div
          className="inline-flex rounded-full border border-zinc-300 bg-white p-0.5"
          role="group"
          aria-label="Mode tampilan katalog"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
              viewMode === 'grid' ? 'bg-[#18181B] text-white' : 'text-zinc-600'
            }`}
          >
            <LayoutGrid className="h-3 w-3" /> Grid
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('table')}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
              viewMode === 'table' ? 'bg-[#18181B] text-white' : 'text-zinc-600'
            }`}
          >
            <Table2 className="h-3 w-3" /> Tabel
          </button>
        </div>
      </div>
    </div>
  );
}
