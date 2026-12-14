import { Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInRouterContext } from 'react-router-dom';
import { LibraryBookCard } from '../components/library/LibraryBookCard';
import { LibraryBookDetailModal } from '../components/library/LibraryBookDetailModal';
import {
  LibraryRouterNavBinder,
  type CategoryFilterKey,
} from '../components/library/LibraryRouterNavBinder';
import { LibraryShellHeader } from '../components/library/LibraryShellHeader';
import { LibrarySubNavbar } from '../components/library/LibrarySubNavbar';
import { PerpustakaanCatalogFilters } from '../components/library/PerpustakaanCatalogFilters';
import { PerpustakaanHeroSection } from '../components/library/PerpustakaanHeroSection';
import { PerpustakaanPagination } from '../components/library/PerpustakaanPagination';
import { PerpustakaanResultsHeader } from '../components/library/PerpustakaanResultsHeader';
import { PerpustakaanTableView } from '../components/library/PerpustakaanTableView';
import {
  mapPublicDocToBook,
  mapStudentMaterialToBook,
  STATIC_PUBLIC_BOOKS,
} from '../components/library/libraryResolver';
import type {
  LibraryAccessFilter,
  LibrarySortKey,
  LibraryTabKey,
  ResolvedLibraryCategory,
  UnifiedLibraryBook,
} from '../components/library/libraryTypes';
import { useOptionalAuth } from '../context/AuthContext';
import { DIGITAL_LIBRARY_CATEGORIES } from '../data/digitalLibrary';
import { publicApi } from '../lib/api';

const PAGE_SIZE = 12;
const FAVORITES_STORAGE_KEY = 'mystiepi_library_favorites';

const ALL_CATEGORIES: readonly CategoryFilterKey[] = [
  'Semua koleksi',
  'Modul Kuliah (RBV)',
  ...DIGITAL_LIBRARY_CATEGORIES.filter((c) => c !== 'Semua koleksi'),
];

export function PerpustakaanPage() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const isCampusMember = Boolean(user && user.primary_role !== 'peserta_umum');
  const inRouter = useInRouterContext();
  const navRef = useRef<((to: string) => void) | null>(null);
  const bindNav = useCallback((fn: (to: string) => void) => {
    navRef.current = fn;
  }, []);

  const [activeTab, setActiveTab] = useState<LibraryTabKey>('all');
  const [accessFilter, setAccessFilter] = useState<LibraryAccessFilter>(
    isCampusMember ? 'ALL' : 'PUBLIC'
  );
  const [userPickedAccessFilter, setUserPickedAccessFilter] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryFilterKey>('Semua koleksi');
  const [prodiFilter, setProdiFilter] = useState<string>('ALL');
  const [semesterFilter, setSemesterFilter] = useState<string>('ALL');
  const [myBooksScope, setMyBooksScope] = useState<'KRS' | 'PRODI'>('KRS');
  const [sortBy, setSortBy] = useState<LibrarySortKey>('default');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [page, setPage] = useState(1);

  const handleSyncFromUrl = useCallback((params: URLSearchParams) => {
    const t = params.get('tab');
    if (t === 'all' || t === 'categories' || t === 'my_books' || t === 'favorites') {
      setActiveTab(t);
    }
    const a = params.get('access');
    if (a === 'ALL' || a === 'PUBLIC' || a === 'MAHASISWA') {
      setAccessFilter(a);
      setUserPickedAccessFilter(true);
    }
    const c = params.get('cat') as CategoryFilterKey | null;
    if (c && ALL_CATEGORIES.includes(c)) setActiveCategory(c);
    const p = params.get('prodi');
    if (p) setProdiFilter(p);
    const s = params.get('sem');
    if (s) setSemesterFilter(s);
    const q = params.get('q');
    if (q !== null) setSearch(q);
    const pg = Number(params.get('page'));
    if (Number.isFinite(pg) && pg >= 1) setPage(pg);
  }, []);

  const [publicDbEntries, setPublicDbEntries] = useState<UnifiedLibraryBook[]>([]);
  const [studentDbEntries, setStudentDbEntries] = useState<UnifiedLibraryBook[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [selectedBook, setSelectedBook] = useState<UnifiedLibraryBook | null>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Perpustakaan Digital Umum & RBV | STIEPI Padang';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    if (!userPickedAccessFilter) {
      setAccessFilter(isCampusMember ? 'ALL' : 'PUBLIC');
    }
  }, [isCampusMember, userPickedAccessFilter]);

  const loadLibraryCatalog = useCallback(() => {
    let active = true;

    Promise.allSettled([
      publicApi.listPublicDocuments('EBOOK_UMUM'),
      publicApi.listLibraryMaterials(),
    ]).then(([pubRes, matRes]) => {
      if (!active) return;

      if (pubRes.status === 'fulfilled' && pubRes.value && Array.isArray(pubRes.value.data)) {
        setPublicDbEntries(pubRes.value.data.map(mapPublicDocToBook));
      }

      if (matRes.status === 'fulfilled' && matRes.value && Array.isArray(matRes.value.data)) {
        setStudentDbEntries(matRes.value.data.map(mapStudentMaterialToBook));
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => loadLibraryCatalog(), [loadLibraryCatalog, user?.id, user?.primary_role]);

  const toggleFavorite = (bookId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(bookId)
        ? prev.filter((id) => id !== bookId)
        : [...prev, bookId];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleOpenFlipbook = (book: UnifiedLibraryBook) => {
    if (!book.canRead) {
      setSelectedBook(book);
      return;
    }
    const targetUrl = `/perpustakaan/baca/${encodeURIComponent(book.id)}`;
    setSelectedBook(null);
    if (navRef.current) {
      navRef.current(targetUrl);
    } else {
      window.location.assign(targetUrl);
    }
  };

  const publicEntries = useMemo(
    () => [...publicDbEntries, ...STATIC_PUBLIC_BOOKS],
    [publicDbEntries]
  );

  const allEntries = useMemo(() => {
    const studentIdSet = new Set(studentDbEntries.map((b) => b.id));
    const uniquePublicEntries = publicEntries.filter((b) => !studentIdSet.has(b.id));
    const myKrsBooks = studentDbEntries.filter((b) => b.inMyKrs);
    const otherStudentBooks = studentDbEntries.filter((b) => !b.inMyKrs);
    return [...myKrsBooks, ...uniquePublicEntries, ...otherStudentBooks];
  }, [publicEntries, studentDbEntries]);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const myBooksCount = useMemo(() => allEntries.filter((b) => b.inMyKrs).length, [allEntries]);
  const myProdiBooksCount = useMemo(
    () => allEntries.filter((b) => b.inMyKrs || b.inMyProdi).length,
    [allEntries]
  );

  const prodiFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of studentDbEntries) {
      for (const c of item.linkedCourses ?? []) {
        const pid = (c as { prodi?: { id?: string; jenjang?: string; namaProdi?: string } | null }).prodi?.id;
        const pInfo = (c as { prodi?: { id?: string; jenjang?: string; namaProdi?: string } | null }).prodi;
        if (pid && pInfo) {
          map.set(pid, `${pInfo.jenjang ?? ''} ${pInfo.namaProdi ?? ''}`.trim());
        }
      }
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [studentDbEntries]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID');
    const effectiveAccess = activeTab === 'my_books' ? 'ALL' : accessFilter;

    const filtered = allEntries.filter((item) => {
      if (activeTab === 'my_books') {
        const matchesScope =
          myBooksScope === 'PRODI' ? Boolean(item.inMyKrs || item.inMyProdi) : item.inMyKrs;
        if (!matchesScope) return false;
      }
      if (activeTab === 'favorites' && !favoriteSet.has(item.id)) return false;
      if (effectiveAccess !== 'ALL' && item.accessLevel !== effectiveAccess) return false;
      if (activeCategory !== 'Semua koleksi' && item.category !== activeCategory) return false;
      if (prodiFilter !== 'ALL' && !(item.prodiIds ?? []).includes(prodiFilter)) return false;
      if (semesterFilter !== 'ALL' && !(item.semesterList ?? []).includes(Number(semesterFilter))) {
        return false;
      }
      if (!query) return true;
      return (
        item.title.toLocaleLowerCase('id-ID').includes(query) ||
        item.category.toLocaleLowerCase('id-ID').includes(query) ||
        item.authorName.toLocaleLowerCase('id-ID').includes(query) ||
        (item.subtitle?.toLocaleLowerCase('id-ID').includes(query) ?? false) ||
        (item.prodiLabel?.toLocaleLowerCase('id-ID').includes(query) ?? false) ||
        (item.kodeMk?.toLocaleLowerCase('id-ID').includes(query) ?? false)
      );
    });

    if (sortBy === 'title_asc') {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title, 'id-ID'));
    }
    if (sortBy === 'title_desc') {
      return [...filtered].sort((a, b) => b.title.localeCompare(a.title, 'id-ID'));
    }
    if (sortBy === 'views_desc') {
      return [...filtered].sort((a, b) => b.viewCount - a.viewCount);
    }
    if (sortBy === 'newest') {
      return [...filtered].sort(
        (a, b) =>
          (b.updatedAt ? Date.parse(b.updatedAt) : 0) -
          (a.updatedAt ? Date.parse(a.updatedAt) : 0)
      );
    }
    return filtered;
  }, [
    allEntries,
    activeTab,
    myBooksScope,
    activeCategory,
    prodiFilter,
    semesterFilter,
    accessFilter,
    favoriteSet,
    search,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleItems = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const featuredItem = publicEntries[0]!;

  const categoryCounts = useMemo(() => {
    const counts = new Map<ResolvedLibraryCategory, number>();
    for (const item of allEntries) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return counts;
  }, [allEntries]);

  return (
    <div className="app-workspace-shell min-h-screen bg-[#F7F5F0] text-[#18181B]">
      <LibraryShellHeader user={user} inRouter={inRouter} />
      {inRouter && (
        <LibraryRouterNavBinder
          onBind={bindNav}
          onSyncFromUrl={handleSyncFromUrl}
          urlState={{
            tab: activeTab,
            access: accessFilter,
            userPickedAccess: userPickedAccessFilter,
            cat: activeCategory,
            prodi: prodiFilter,
            sem: semesterFilter,
            q: search,
            page: currentPage,
          }}
        />
      )}
      <PerpustakaanHeroSection
        publicCount={publicEntries.length}
        studentCount={studentDbEntries.length}
        featuredItem={featuredItem}
        onSelectPublic={() => {
          setUserPickedAccessFilter(true);
          setAccessFilter('PUBLIC');
          setActiveTab('all');
          setPage(1);
        }}
        onSelectStudent={() => {
          setUserPickedAccessFilter(true);
          setAccessFilter('MAHASISWA');
          setActiveTab('all');
          setPage(1);
        }}
        onOpenFeatured={() => handleOpenFlipbook(featuredItem)}
      />

      <LibrarySubNavbar
        activeTab={activeTab}
        onTabChange={(t) => {
          setActiveTab(t);
          setPage(1);
        }}
        accessFilter={accessFilter}
        onAccessFilterChange={(f) => {
          setUserPickedAccessFilter(true);
          setAccessFilter(f);
          setPage(1);
        }}
        sortBy={sortBy}
        onSortChange={setSortBy}
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        counts={{
          all: allEntries.length,
          myBooks: myBooksCount,
          favorites: favoriteIds.length,
          publicCount: publicEntries.length,
          studentCount: studentDbEntries.length,
        }}
      />

      <section id="koleksi" className="scroll-mt-32 py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <PerpustakaanCatalogFilters
            activeTab={activeTab}
            activeCategory={activeCategory}
            accessFilter={accessFilter}
            allCategories={ALL_CATEGORIES}
            categoryCounts={categoryCounts}
            prodiFilter={prodiFilter}
            prodiFilterOptions={prodiFilterOptions}
            semesterFilter={semesterFilter}
            hasUser={Boolean(user)}
            myBooksCount={myBooksCount}
            myProdiBooksCount={myProdiBooksCount}
            myBooksScope={myBooksScope}
            onSelectCategory={(category) => {
              setActiveCategory(category);
              if (category === 'Modul Kuliah (RBV)') {
                setUserPickedAccessFilter(true);
                setAccessFilter('ALL');
              }
              if (activeTab === 'categories') setActiveTab('all');
              setPage(1);
            }}
            onChangeProdi={(val) => {
              setProdiFilter(val);
              setPage(1);
            }}
            onChangeSemester={(val) => {
              setSemesterFilter(val);
              setPage(1);
            }}
            onChangeMyBooksScope={(scope) => {
              setMyBooksScope(scope);
              setPage(1);
            }}
          />

          <PerpustakaanResultsHeader
            totalCount={filteredItems.length}
            accessFilter={accessFilter}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />

          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
              <Search className="mx-auto h-7 w-7 text-zinc-400" />
              <p className="mt-3 text-sm font-semibold">
                {activeTab === 'favorites'
                  ? 'Belum ada e-book yang ditandai favorit.'
                  : activeTab === 'my_books'
                    ? 'Belum ada modul RBV pada KRS aktif Anda.'
                    : 'Belum ada bacaan yang cocok.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveCategory('Semua koleksi');
                  setUserPickedAccessFilter(true);
                  setAccessFilter('ALL');
                  setActiveTab('all');
                }}
                className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-[#DC171F] underline underline-offset-4 cursor-pointer"
              >
                Tampilkan semua koleksi
              </button>
            </div>
          ) : viewMode === 'table' ? (
            <PerpustakaanTableView
              items={visibleItems}
              onSelectBook={setSelectedBook}
              onOpenFlipbook={handleOpenFlipbook}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleItems.map((item, index) => (
                <LibraryBookCard
                  key={item.id}
                  item={item}
                  displayIndex={(currentPage - 1) * PAGE_SIZE + index + 1}
                  isFavorite={favoriteSet.has(item.id)}
                  onToggleFavorite={toggleFavorite}
                  onSelectBook={setSelectedBook}
                  onOpenFlipbook={handleOpenFlipbook}
                />
              ))}
            </div>
          )}

          <PerpustakaanPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPrev={() => setPage((c) => Math.max(1, c - 1))}
            onNext={() => setPage((c) => Math.min(totalPages, c + 1))}
          />
        </div>
      </section>

      <LibraryBookDetailModal
        book={selectedBook}
        isFavorite={selectedBook ? favoriteSet.has(selectedBook.id) : false}
        onClose={() => setSelectedBook(null)}
        onToggleFavorite={toggleFavorite}
        onOpenFlipbook={handleOpenFlipbook}
      />
    </div>
  );
}
