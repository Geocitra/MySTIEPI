import type { CategoryFilterKey } from './LibraryRouterNavBinder';
import type { LibraryAccessFilter, LibraryTabKey } from './libraryTypes';

interface PerpustakaanCatalogFiltersProps {
  activeTab: LibraryTabKey;
  activeCategory: CategoryFilterKey;
  accessFilter: LibraryAccessFilter;
  allCategories: readonly CategoryFilterKey[];
  categoryCounts: Map<CategoryFilterKey, number>;
  prodiFilter: string;
  prodiFilterOptions: Array<{ id: string; label: string }>;
  semesterFilter: string;
  hasUser: boolean;
  myBooksCount: number;
  myProdiBooksCount: number;
  myBooksScope: 'KRS' | 'PRODI';
  onSelectCategory: (cat: CategoryFilterKey) => void;
  onChangeProdi: (val: string) => void;
  onChangeSemester: (val: string) => void;
  onChangeMyBooksScope: (scope: 'KRS' | 'PRODI') => void;
}

export function PerpustakaanCatalogFilters({
  activeTab,
  activeCategory,
  accessFilter,
  allCategories,
  categoryCounts,
  prodiFilter,
  prodiFilterOptions,
  semesterFilter,
  hasUser,
  myBooksCount,
  myProdiBooksCount,
  myBooksScope,
  onSelectCategory,
  onChangeProdi,
  onChangeSemester,
  onChangeMyBooksScope,
}: PerpustakaanCatalogFiltersProps) {
  return (
    <>
      {(activeTab === 'categories' || activeCategory !== 'Semua koleksi' || accessFilter !== 'PUBLIC') && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter kategori koleksi">
            {allCategories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={activeCategory === category}
                onClick={() => onSelectCategory(category)}
                className={`shrink-0 rounded-full px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  activeCategory === category
                    ? 'bg-[#18181B] text-white'
                    : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {category}
                {category !== 'Semua koleksi' && (
                  <span className="ml-1.5 opacity-70">
                    ({categoryCounts.get(category) ?? 0})
                  </span>
                )}
              </button>
            ))}
          </div>

          {(prodiFilterOptions.length > 0 || activeTab === 'categories') && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="Filter Program Studi"
                value={prodiFilter}
                onChange={(e) => onChangeProdi(e.target.value)}
                className="rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase text-zinc-700"
              >
                <option value="ALL">Semua Prodi / Jurusan</option>
                {prodiFilterOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter Semester"
                value={semesterFilter}
                onChange={(e) => onChangeSemester(e.target.value)}
                className="rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase text-zinc-700"
              >
                <option value="ALL">Semua Semester</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {activeTab === 'my_books' && hasUser && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-950">
          <div>
            <span className="font-bold">Buku Saya (Sesuai KRS Aktif)</span>
            <span className="text-emerald-800 ml-2">
              Menampilkan Modul BMP &amp; Bahan Ajar sesuai KRS disetujui dan Program Studi akun Anda.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
              {myBooksCount} Judul KRS
            </span>
            <button
              type="button"
              onClick={() => onChangeMyBooksScope('KRS')}
              className={`font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border cursor-pointer ${
                myBooksScope === 'KRS'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-emerald-800 border-emerald-200'
              }`}
            >
              KRS Aktif ({myBooksCount})
            </button>
            <button
              type="button"
              onClick={() => onChangeMyBooksScope('PRODI')}
              className={`font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border cursor-pointer ${
                myBooksScope === 'PRODI'
                  ? 'bg-[#18181B] text-white border-[#18181B]'
                  : 'bg-white text-emerald-800 border-emerald-200'
              }`}
            >
              Prodi Saya ({myProdiBooksCount})
            </button>
          </div>
        </div>
      )}

      {activeTab === 'my_books' && !hasUser && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 flex flex-wrap items-center justify-between gap-4 text-xs text-amber-950">
          <div>
            <div className="font-mono font-bold uppercase text-amber-800">
              Masuk untuk Melihat Rak Saya (KRS)
            </div>
            <p className="mt-1">
              Rak Saya menampilkan Buku Materi Pokok (RBV) sesuai mata kuliah KRS yang aktif
              pada akun mahasiswa Anda.
            </p>
          </div>
          <a
            href="/login"
            className="rounded-full bg-[#18181B] px-5 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-[#DC171F]"
          >
            Masuk Akun Mahasiswa →
          </a>
        </div>
      )}
    </>
  );
}
