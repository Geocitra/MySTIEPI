import { Bookmark, BookMarked, FolderKanban, Library, Search } from 'lucide-react';
import type {
  LibraryAccessFilter,
  LibrarySortKey,
  LibraryTabKey,
} from './libraryTypes';

interface LibrarySubNavbarProps {
  activeTab: LibraryTabKey;
  onTabChange: (tab: LibraryTabKey) => void;
  accessFilter: LibraryAccessFilter;
  onAccessFilterChange: (filter: LibraryAccessFilter) => void;
  sortBy: LibrarySortKey;
  onSortChange: (sort: LibrarySortKey) => void;
  search: string;
  onSearchChange: (value: string) => void;
  counts: {
    all: number;
    myBooks: number;
    favorites: number;
    publicCount: number;
    studentCount: number;
  };
}

export function LibrarySubNavbar({
  activeTab,
  onTabChange,
  accessFilter,
  onAccessFilterChange,
  sortBy,
  onSortChange,
  search,
  onSearchChange,
  counts,
}: LibrarySubNavbarProps) {
  const tabs: Array<{ key: LibraryTabKey; label: string; count?: number; icon: typeof Library }> = [
    { key: 'all', label: 'Semua Koleksi', count: counts.all, icon: Library },
    { key: 'categories', label: 'Kategori', icon: FolderKanban },
    { key: 'my_books', label: 'Rak Saya (KRS)', count: counts.myBooks, icon: BookMarked },
    { key: 'favorites', label: 'Favorit', count: counts.favorites, icon: Bookmark },
  ];

  return (
    <div className="sticky top-16 z-20 border-y border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Kotobee-style sub-navbar tabs */}
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0" aria-label="Rak perpustakaan digital">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onTabChange(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#18181B] text-white'
                      : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] ${
                        isActive ? 'bg-white/20 text-white' : 'bg-zinc-200 text-zinc-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Search + Sort by */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Cari bacaan berdasarkan judul, kode MK, atau topik</span>
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari judul, kode MK..."
                aria-label="Cari bacaan berdasarkan judul, kode MK, atau topik"
                className="w-full rounded-full border border-zinc-300 bg-[#F7F5F0] py-2 pl-10 pr-4 text-xs outline-none transition focus:border-[#18181B] focus:bg-white"
              />
            </label>

            <label className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">Urutkan:</span>
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as LibrarySortKey)}
                aria-label="Urutkan koleksi pustaka"
                className="rounded-full border border-zinc-300 bg-[#F7F5F0] px-3.5 py-2 font-mono text-[11px] font-bold text-[#18181B] outline-none"
              >
                <option value="default">Default (Terbuka &amp; RBV)</option>
                <option value="title_asc">Judul (A–Z)</option>
                <option value="title_desc">Judul (Z–A)</option>
                <option value="views_desc">Terpopuler (Views)</option>
                <option value="newest">Terbaru Ditambahkan</option>
              </select>
            </label>
          </div>
        </div>

        {/* Filter Level Akses: Umum vs Khusus Mahasiswa */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Filter level akses e-book">
            {(
              [
                { key: 'PUBLIC', label: `E-Book Umum · Terbuka (${counts.publicCount})` },
                { key: 'ALL', label: `Semua Akses (${counts.all})` },
                { key: 'MAHASISWA', label: `Materi Kuliah · Khusus Mahasiswa (${counts.studentCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onAccessFilterChange(item.key)}
                className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  accessFilter === item.key
                    ? item.key === 'MAHASISWA'
                      ? 'bg-[#DC171F] text-white'
                      : 'bg-[#18181B] text-white'
                    : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10px] text-zinc-500">
            Klik kartu e-book untuk lihat sinopsis &amp; buka Inline Reader
          </span>
        </div>
      </div>
    </div>
  );
}
