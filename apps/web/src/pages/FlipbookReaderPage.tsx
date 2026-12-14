import {
  ArrowLeft,
  BookOpen,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  StickyNote,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FlipbookCanvasViewer } from '../components/library/FlipbookCanvasViewer';
import { DrmViolationModal } from '../components/library/DrmViolationModal';
import { useReaderDrmGuard } from '../components/library/useReaderDrmGuard';
import { resolveBookForFlipbook } from '../components/library/libraryResolver';
import type { UnifiedLibraryBook } from '../components/library/libraryTypes';
import { useOptionalAuth } from '../context/AuthContext';

export function FlipbookReaderPage() {
  const { bookId } = useParams<{ bookId: string }>();
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const [book, setBook] = useState<UnifiedLibraryBook | null>(null);
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nightMode, setNightMode] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [showPageList, setShowPageList] = useState(false);
  const [showNotebook, setShowNotebook] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isProtectedRbv = book?.accessLevel === 'MAHASISWA';
  const watermarkLabel = user
    ? user.mahasiswaProfile?.nim
      ? `${user.mahasiswaProfile.nim} • ${user.nama_lengkap}`
      : user.nama_lengkap
    : 'RBV Terproteksi';

  const { violation: drmViolation, dismissViolation } = useReaderDrmGuard(
    !locked && !error && Boolean(pdfData)
  );

  useEffect(() => {
    if (!bookId) {
      setError('ID e-book tidak valid.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setLocked(false);

    resolveBookForFlipbook(bookId)
      .then((res) => {
        if (!active) return;
        setBook(res.book);
        setLocked(res.locked);
        setPdfData(res.pdfData ?? null);
        document.title = `${res.book.title} — Flipbook | STIEPI`;
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal membuka halaman Flipbook.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookId]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Browser may block fullscreen outside direct gesture
    }
  };

  return (
    <div
      className={`app-workspace-shell flex h-screen flex-col overflow-hidden transition-colors ${
        nightMode ? 'bg-zinc-950 text-white' : 'bg-[#ECEAE3] text-[#18181B]'
      }`}
    >
      {/* Top Reader Bar */}
      <header className="flipbook-reader-bar shrink-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-[#18181B] px-4 py-3 text-white shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/perpustakaan"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-3.5 py-2 font-mono text-[11px] font-bold uppercase text-white hover:bg-zinc-700 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Perpustakaan
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm sm:text-base font-extrabold uppercase">
              {book?.title ?? 'Flipbook Reader STIEPI'}
            </h1>
            <p className="truncate font-mono text-[10px] text-zinc-400">
              {book
                ? `${book.category} • ${book.authorName}${book.viewCount > 0 ? ` • ${book.viewCount} views` : ''}`
                : 'Memuat metadata pustaka...'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {book?.accessLevel === 'MAHASISWA' ? (
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-[#DC171F]/20 px-3 py-1.5 font-mono text-[10px] font-bold text-red-300">
              <Lock className="h-3 w-3" /> Mode Proteksi RBV Mahasiswa
            </span>
          ) : (
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-zinc-800 border border-zinc-700 px-3 py-1.5 font-mono text-[10px] font-bold text-zinc-200">
              <Lock className="h-3 w-3 text-[#CCFF00]" /> Mode Baca Flipbook (Read-Only)
            </span>
          )}

          <div className="flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/95 px-2.5 py-1 text-white">
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              aria-label="Perkecil zoom"
              className="rounded-full p-1 text-white hover:bg-zinc-700 cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>

            <input
              type="range"
              min={50}
              max={250}
              step={5}
              value={Math.round(zoomScale * 100)}
              onChange={(e) => setZoomScale(Number(e.target.value) / 100)}
              aria-label="Slider level zoom flipbook"
              className="hidden sm:block w-24 accent-[#CCFF00] cursor-pointer"
            />

            <select
              value={Math.round(zoomScale * 100)}
              onChange={(e) => setZoomScale(Number(e.target.value) / 100)}
              aria-label="Pilih level zoom"
              className="rounded-full bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white outline-none cursor-pointer"
            >
              {![50, 75, 100, 125, 150, 175, 200, 250].includes(Math.round(zoomScale * 100)) && (
                <option value={Math.round(zoomScale * 100)}>
                  {Math.round(zoomScale * 100)}%
                </option>
              )}
              {[50, 75, 100, 125, 150, 175, 200, 250].map((pct) => (
                <option key={pct} value={pct}>
                  {pct}%
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
              aria-label="Perbesar zoom"
              className="rounded-full p-1 text-white hover:bg-zinc-700 cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>

            {Math.round(zoomScale * 100) !== 100 && (
              <button
                type="button"
                onClick={() => setZoomScale(1)}
                aria-label="Reset zoom 100%"
                title="Reset 100%"
                className="rounded-full p-1 text-[#CCFF00] hover:bg-zinc-700 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowNotebook((prev) => !prev)}
            aria-label="Catatan, bookmark & cari kata"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] font-bold uppercase cursor-pointer ${
              showNotebook
                ? 'border-[#CCFF00] bg-[#CCFF00] text-[#0A0A0A]'
                : 'border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700'
            }`}
          >
            <StickyNote className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Catatan &amp; Cari</span>
          </button>

          <button
            type="button"
            onClick={() => setNightMode((prev) => !prev)}
            aria-label="Mode baca malam"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700 cursor-pointer"
          >
            {nightMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label="Layar penuh"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Page Body */}
      {loading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <BookOpen className="h-8 w-8 animate-pulse text-[#DC171F]" />
          <div className="font-mono text-xs font-bold uppercase text-zinc-500">
            Mengunduh &amp; menyusun Flipbook...
          </div>
        </div>
      ) : locked && book ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-lg rounded-3xl border border-zinc-200 bg-white p-8 text-center text-[#18181B] shadow-xl space-y-4">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-[#DC171F]">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="font-display text-2xl font-extrabold uppercase">{book.title}</h2>
            <p className="text-sm leading-relaxed text-zinc-600">
              E-book materi kuliah (RBV) ini khusus untuk mahasiswa terdaftar &amp; sivitas STIEPI.
              Silakan masuk menggunakan akun mahasiswa Anda atau kembali membaca koleksi{' '}
              <strong>E-Book Umum</strong>.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/login"
                className="rounded-full bg-[#DC171F] px-6 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-red-700"
              >
                Masuk Akun Mahasiswa →
              </Link>
              <Link
                to="/perpustakaan"
                className="rounded-full border border-zinc-300 px-5 py-2.5 font-mono text-xs font-bold uppercase text-zinc-700 hover:bg-zinc-100"
              >
                Lihat E-Book Umum
              </Link>
            </div>
          </div>
        </div>
      ) : error ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-red-300 bg-red-50 p-6 text-center text-xs text-red-800 space-y-3">
            <div className="font-mono font-bold uppercase">Dokumen Tidak Dapat Dibuka</div>
            <p>{error}</p>
            <Link
              to="/perpustakaan"
              className="inline-block rounded-full bg-[#18181B] px-5 py-2 font-mono text-[11px] font-bold uppercase text-white"
            >
              Kembali ke Perpustakaan
            </Link>
          </div>
        </div>
      ) : (
        pdfData &&
        book &&
        bookId && (
          <div className={`flex flex-1 min-h-0 flex-col transition-all ${drmViolation ? 'blur-md pointer-events-none select-none' : ''}`}>
            <FlipbookCanvasViewer
              bookKey={bookId}
              pdfData={pdfData}
              title={book.title}
              nightMode={nightMode}
              zoomScale={zoomScale}
              onZoomChange={setZoomScale}
              showPageList={showPageList}
              onTogglePageList={() => setShowPageList((p) => !p)}
              showNotebook={showNotebook}
              onToggleNotebook={() => setShowNotebook((p) => !p)}
              protectedMode={true}
              watermarkLabel={isProtectedRbv ? watermarkLabel : undefined}
              isLoggedIn={Boolean(user)}
            />
          </div>
        )
      )}

      <DrmViolationModal violation={drmViolation} onDismiss={dismissViolation} />
    </div>
  );
}
