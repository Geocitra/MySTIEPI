import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { STUDENT_SEARCH_MENUS } from '../../config/portalNavigation';
import type { KrsEnrollmentItem } from '../../lib/studentApi';

interface QuickMenuItem {
  label: string;
  category: string;
  to: string;
  keywords?: string;
}

interface QuickMenuSearchProps {
  activeCourses: KrsEnrollmentItem[];
}

export function QuickMenuSearch({ activeCourses }: QuickMenuSearchProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allItems = useMemo<QuickMenuItem[]>(() => {
    const courseItems: QuickMenuItem[] = activeCourses.map((c) => ({
      label: `${c.kelas.mataKuliah.kodeMk} — ${c.kelas.mataKuliah.namaMk}`,
      category: 'Ruang Tutorial Online',
      to: `/dashboard/kelas/${c.kelas.id}`,
    }));
    return [...STUDENT_SEARCH_MENUS, ...courseItems];
  }, [activeCourses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 6);
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.keywords?.toLowerCase().includes(q) ?? false)
    );
  }, [allItems, query]);

  return (
    <div className="relative w-full sm:w-80">
      <div className="flex items-center gap-2 bg-white border border-zinc-300 rounded-full px-3.5 py-2 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-blue-100 transition-all">
        <Search className="w-4 h-4 text-zinc-400 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Cari Menu atau Mata Kuliah..."
          className="w-full text-xs bg-transparent outline-none text-[#18181B] placeholder:text-zinc-400"
        />
        <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold text-zinc-500 bg-zinc-100 border border-zinc-200 rounded">
          /
        </kbd>
      </div>

      {open && (
        <div className="absolute right-0 left-0 sm:left-auto sm:w-96 mt-2 bg-white border border-zinc-200 rounded-2xl shadow-xl z-30 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-4 text-xs text-zinc-500 text-center">
              Menu atau mata kuliah tidak ditemukan.
            </div>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y divide-zinc-100">
              {filtered.map((item) => (
                <li key={`${item.to}-${item.label}`}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setOpen(false);
                      setQuery('');
                      navigate(item.to);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F7F5F0] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-[#18181B] truncate">
                      {item.label}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#1D4ED8] shrink-0">
                      {item.category}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
