import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { STUDENT_SEARCH_MENUS } from '../../config/portalNavigation';

interface SidebarQuickSearchProps {
  collapsed: boolean;
  onExpandSidebar?: () => void;
  onNavigate?: () => void;
}

export function SidebarQuickSearch({
  collapsed,
  onExpandSidebar,
  onNavigate,
}: SidebarQuickSearchProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        if (collapsed) return;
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
  }, [collapsed]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STUDENT_SEARCH_MENUS.slice(0, 6);
    return STUDENT_SEARCH_MENUS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.keywords?.toLowerCase().includes(q) ?? false)
    );
  }, [query]);

  if (collapsed) {
    return (
      <div className="px-2 pt-3 pb-1 flex justify-center">
        <button
          type="button"
          onClick={() => {
            onExpandSidebar?.();
            setTimeout(() => inputRef.current?.focus(), 120);
          }}
          title="Cari Menu (Tekan / saat terbuka)"
          className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative px-3 pt-3 pb-1">
      <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/10 px-3 py-2 focus-within:border-[#F87171] focus-within:bg-white/15 transition-colors">
        <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 160)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && filtered[0]) {
              navigate(filtered[0].to);
              setOpen(false);
              setQuery('');
              onNavigate?.();
            }
          }}
          placeholder="Cari Menu..."
          aria-label="Cari menu portal mahasiswa"
          className="w-full bg-transparent text-xs text-white placeholder:text-zinc-400 focus:outline-none"
        />
        <kbd className="font-mono text-[10px] font-bold text-zinc-300 bg-white/10 border border-white/15 rounded px-1.5 py-0.5 shrink-0">
          /
        </kbd>
      </div>

      {open && (
        <div className="absolute left-3 right-3 mt-1.5 rounded-xl bg-[#27272A] border border-white/15 shadow-2xl overflow-hidden z-50 max-h-64 overflow-y-auto sidebar-scroll">
          {filtered.length === 0 ? (
            <div className="px-3 py-3 text-[11px] text-zinc-400">
              Menu tidak ditemukan untuk &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={`${item.category}-${item.to}-${item.label}`}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  navigate(item.to);
                  setOpen(false);
                  setQuery('');
                  onNavigate?.();
                }}
                className="w-full text-left px-3 py-2 hover:bg-white/10 flex flex-col gap-0.5 border-b border-white/5 last:border-b-0 cursor-pointer"
              >
                <span className="text-xs font-semibold text-white truncate">{item.label}</span>
                <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider truncate">
                  {item.category}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
