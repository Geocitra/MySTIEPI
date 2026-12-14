import { Bookmark, BookOpen, Search, StickyNote, Trash2, X } from 'lucide-react';
import type * as pdfjsLib from 'pdfjs-dist';
import { useEffect, useState, type FormEvent } from 'react';
import { publicApi, type LibraryAnnotationItem } from '../../lib/api';

interface LibraryNotebookDrawerProps {
  bookKey: string;
  currentPage: number;
  numPages: number;
  nightMode: boolean;
  isLoggedIn: boolean;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  onJumpPage: (page: number) => void;
  onClose: () => void;
}

export function LibraryNotebookDrawer({
  bookKey,
  currentPage,
  numPages,
  nightMode,
  isLoggedIn,
  pdfDoc,
  onJumpPage,
  onClose,
}: LibraryNotebookDrawerProps) {
  const [tab, setTab] = useState<'notes' | 'search'>('notes');
  const [annotations, setAnnotations] = useState<LibraryAnnotationItem[]>([]);
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState<Array<{ page: number; snippet: string }>>([]);

  useEffect(() => {
    if (!isLoggedIn || !bookKey) return;
    let active = true;
    publicApi
      .listLibraryAnnotations(bookKey)
      .then((res) => {
        if (active) setAnnotations(res.data);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [bookKey, isLoggedIn]);

  const handleBookmarkPage = async () => {
    if (!isLoggedIn) return;
    setSaving(true);
    setError(null);
    try {
      const res = await publicApi.createLibraryAnnotation(bookKey, {
        page_number: currentPage,
        kind: 'BOOKMARK',
        note_text: `Bookmark Halaman ${currentPage}`,
      });
      setAnnotations((prev) =>
        prev.some((a) => a.id === res.data.id) ? prev : [res.data, ...prev]
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan bookmark');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn || !noteText.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await publicApi.createLibraryAnnotation(bookKey, {
        page_number: currentPage,
        kind: 'NOTE',
        note_text: noteText.trim(),
      });
      setAnnotations((prev) => [res.data, ...prev]);
      setNoteText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan catatan');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await publicApi.deleteLibraryAnnotation(id);
      setAnnotations((prev) => prev.filter((a) => a.id !== id));
    } catch {
      // ignore
    }
  };

  const handleSearchPdf = async (e: FormEvent) => {
    e.preventDefault();
    const term = query.trim().toLowerCase();
    if (!pdfDoc || !term) return;
    setSearching(true);
    setMatches([]);
    try {
      const found: Array<{ page: number; snippet: string }> = [];
      const maxPages = Math.min(numPages, pdfDoc.numPages);
      for (let p = 1; p <= maxPages; p += 1) {
        const page = await pdfDoc.getPage(p);
        const content = await page.getTextContent();
        const text = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ');
        const idx = text.toLowerCase().indexOf(term);
        if (idx >= 0) {
          const start = Math.max(0, idx - 35);
          const end = Math.min(text.length, idx + term.length + 65);
          found.push({
            page: p,
            snippet: `${start > 0 ? '...' : ''}${text.slice(start, end)}${end < text.length ? '...' : ''}`,
          });
          if (found.length >= 25) break;
        }
      }
      setMatches(found);
    } finally {
      setSearching(false);
    }
  };

  return (
    <aside
      aria-label="Alat bantu belajar pustaka"
      className={`h-full min-h-0 w-72 sm:w-80 shrink-0 overflow-y-auto border-l p-4 flex flex-col gap-3 text-xs ${
        nightMode ? 'border-zinc-800 bg-zinc-900 text-zinc-100' : 'border-zinc-200 bg-white text-[#18181B]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-zinc-200/20 pb-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('notes')}
            className={`px-3 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer ${
              tab === 'notes' ? 'bg-[#DC171F] text-white' : 'bg-zinc-500/15 text-zinc-400'
            }`}
          >
            Catatan &amp; Bookmark
          </button>
          <button
            type="button"
            onClick={() => setTab('search')}
            className={`px-3 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer ${
              tab === 'search' ? 'bg-[#DC171F] text-white' : 'bg-zinc-500/15 text-zinc-400'
            }`}
          >
            Cari Kata
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel catatan"
          className="p-1 rounded-full hover:bg-zinc-500/15 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {tab === 'notes' ? (
        !isLoggedIn ? (
          <div className="rounded-xl border border-amber-300/60 bg-amber-50/90 p-3 text-amber-950 space-y-2">
            <p className="font-semibold">Masuk untuk Menyimpan Bookmark &amp; Catatan</p>
            <p className="text-[11px]">
              Bookmark dan catatan belajar tersimpan per akun mahasiswa di database STIEPI.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {error && <div className="text-[11px] text-red-500 font-medium">{error}</div>}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleBookmarkPage()}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#18181B] px-3 py-2 font-mono text-[10px] font-bold uppercase text-white hover:bg-zinc-800 cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5 text-[#CCFF00]" /> Tandai Hal. {currentPage}
            </button>

            <form onSubmit={handleAddNote} className="space-y-2">
              <textarea
                rows={2}
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={`Tulis catatan belajar untuk Hal. ${currentPage}...`}
                className={`w-full rounded-xl border p-2.5 text-xs outline-none ${
                  nightMode
                    ? 'border-zinc-700 bg-zinc-800 text-white'
                    : 'border-zinc-300 bg-[#F7F5F0] text-[#18181B]'
                }`}
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#DC171F] px-3 py-2 font-mono text-[10px] font-bold uppercase text-white cursor-pointer"
              >
                <StickyNote className="h-3.5 w-3.5" /> Simpan Catatan Hal. {currentPage}
              </button>
            </form>

            <div className="space-y-2 pt-2 border-t border-zinc-200/20">
              {annotations.length === 0 ? (
                <p className="text-[11px] text-zinc-500">Belum ada bookmark atau catatan.</p>
              ) : (
                annotations.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-2.5 space-y-1 ${
                      nightMode ? 'border-zinc-700 bg-zinc-800/70' : 'border-zinc-200 bg-[#F7F5F0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpPage(item.pageNumber)}
                        className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#DC171F] hover:underline cursor-pointer"
                      >
                        <BookOpen className="h-3 w-3" /> Hal. {item.pageNumber} ({item.kind})
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        aria-label="Hapus catatan"
                        className="text-zinc-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    {item.noteText && <p className="text-[11px] leading-relaxed">{item.noteText}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        )
      ) : (
        <div className="space-y-3">
          <form onSubmit={handleSearchPdf} className="flex gap-1.5">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kata di dalam modul..."
              className={`flex-1 rounded-full border px-3 py-1.5 text-xs outline-none ${
                nightMode
                  ? 'border-zinc-700 bg-zinc-800 text-white'
                  : 'border-zinc-300 bg-[#F7F5F0] text-[#18181B]'
              }`}
            />
            <button
              type="submit"
              disabled={searching}
              aria-label="Cari di buku"
              className="rounded-full bg-[#18181B] px-3 py-1.5 text-white cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          </form>

          {searching ? (
            <p className="font-mono text-[11px] text-zinc-500">Memindai teks halaman...</p>
          ) : matches.length === 0 ? (
            <p className="text-[11px] text-zinc-500">
              Masukkan kata kunci untuk melompat ke halaman yang relevan.
            </p>
          ) : (
            <div className="space-y-2">
              {matches.map((m, idx) => (
                <button
                  key={`${m.page}-${idx}`}
                  type="button"
                  onClick={() => onJumpPage(m.page)}
                  className={`w-full text-left rounded-xl border p-2.5 space-y-1 cursor-pointer ${
                    nightMode
                      ? 'border-zinc-700 bg-zinc-800 hover:border-[#CCFF00]'
                      : 'border-zinc-200 bg-[#F7F5F0] hover:border-[#DC171F]'
                  }`}
                >
                  <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                    Halaman {m.page}
                  </div>
                  <p className="text-[11px] leading-snug opacity-85">{m.snippet}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
