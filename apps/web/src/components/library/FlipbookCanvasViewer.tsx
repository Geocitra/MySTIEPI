import { PageFlip } from 'page-flip';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlipbookControlsBar } from './FlipbookControlsBar';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;

interface FlipbookCanvasViewerProps {
  pdfData: ArrayBuffer;
  title: string;
  nightMode: boolean;
  zoomScale: number;
  onZoomChange: (nextScale: number | ((prev: number) => number)) => void;
  showPageList: boolean;
  onTogglePageList: () => void;
}

export function FlipbookCanvasViewer({
  pdfData,
  title,
  nightMode,
  zoomScale,
  onZoomChange,
  showPageList,
  onTogglePageList,
}: FlipbookCanvasViewerProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const flipRef = useRef<PageFlip | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const cancelledRef = useRef<{ value: boolean }>({ value: false });
  const pageImgsRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const pageLoadedBadgeRef = useRef<Map<number, HTMLElement>>(new Map());
  const renderedPagesRef = useRef<Set<number>>(new Set());
  const renderingPagesRef = useRef<Set<number>>(new Set());

  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({});
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);

  const renderPageToImage = useCallback(async (pageNum: number, cancelled: { value: boolean }) => {
    const pdf = pdfDocRef.current;
    if (!pdf || pageNum < 1 || pageNum > pdf.numPages) return;
    if (renderedPagesRef.current.has(pageNum) || renderingPagesRef.current.has(pageNum)) return;

    renderingPagesRef.current.add(pageNum);
    try {
      const page = await pdf.getPage(pageNum);
      if (cancelled.value) return;

      const viewport = page.getViewport({ scale: 2.2 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      if (cancelled.value) return;

      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const img = pageImgsRef.current.get(pageNum);
      if (img) {
        img.src = dataUrl;
        img.classList.remove('opacity-0');
      }
      const badge = pageLoadedBadgeRef.current.get(pageNum);
      if (badge) {
        badge.classList.add('hidden');
      }
      renderedPagesRef.current.add(pageNum);
      setThumbnails((prev) => (prev[pageNum] ? prev : { ...prev, [pageNum]: dataUrl }));
    } catch {
      // Keep placeholder cleanly if a single page fails to rasterize
    } finally {
      renderingPagesRef.current.delete(pageNum);
    }
  }, []);

  const warmPageWindow = useCallback(
    (centerPage: number, cancelled: { value: boolean }) => {
      const total = pdfDocRef.current?.numPages ?? 0;
      const targets = [
        centerPage,
        centerPage + 1,
        centerPage + 2,
        centerPage + 3,
        centerPage - 1,
      ].filter((p) => p >= 1 && p <= total);
      for (const p of targets) {
        void renderPageToImage(p, cancelled);
      }
    },
    [renderPageToImage]
  );

  useEffect(() => {
    const cancelled = { value: false };
    cancelledRef.current = cancelled;
    setLoadingPdf(true);
    setRenderError(null);
    renderedPagesRef.current.clear();
    renderingPagesRef.current.clear();
    pageImgsRef.current.clear();
    pageLoadedBadgeRef.current.clear();
    setThumbnails({});

    const init = async () => {
      try {
        const bufferCopy = pdfData.slice(0);
        const task = pdfjsLib.getDocument({ data: bufferCopy });
        const pdf = await task.promise;
        if (cancelled.value) {
          await pdf.cleanup();
          await task.destroy();
          return;
        }
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setCurrentPage(1);
        setPageInput('1');

        const firstPage = await pdf.getPage(1);
        if (cancelled.value) return;
        const firstVp = firstPage.getViewport({ scale: 1 });
        const ratio = firstVp.height / Math.max(firstVp.width, 1);

        const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
        const isNarrow = vw < 768;
        const maxSingleH = Math.min(Math.max(vh - 185, 380), 640);
        const maxWidthBudget = isNarrow ? vw - 48 : Math.floor((vw - 310) / 2);
        const rawWidth = Math.min(Math.floor(maxSingleH / Math.max(ratio, 0.5)), Math.max(maxWidthBudget, 260));
        const baseWidth = Math.min(Math.max(rawWidth, 260), 440);
        const baseHeight = Math.min(Math.max(Math.round(baseWidth * ratio), 360), 660);

        const stage = stageRef.current;
        if (!stage) return;
        stage.innerHTML = '';

        const host = document.createElement('div');
        host.className = 'mx-auto select-none';
        stage.appendChild(host);

        const pageElements: HTMLElement[] = [];
        for (let p = 1; p <= pdf.numPages; p += 1) {
          const el = document.createElement('div');
          const isHard = p === 1 || p === pdf.numPages;
          el.setAttribute('data-density', isHard ? 'hard' : 'soft');
          el.className =
            'relative overflow-hidden bg-white shadow-inner border border-zinc-200 flex items-center justify-center';

          const loader = document.createElement('div');
          loader.className =
            'absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#FAF8F5] text-zinc-400 font-mono text-[11px] uppercase';
          loader.textContent = `Memuat halaman ${p}...`;
          el.appendChild(loader);
          pageLoadedBadgeRef.current.set(p, loader);

          const img = document.createElement('img');
          img.alt = `${title} — Halaman ${p}`;
          img.className = 'h-full w-full object-contain opacity-0 transition-opacity duration-300';
          el.appendChild(img);
          pageImgsRef.current.set(p, img);

          const pageFooter = document.createElement('span');
          pageFooter.className =
            'pointer-events-none absolute bottom-2 right-3 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[9px] text-white';
          pageFooter.textContent = `${p} / ${pdf.numPages}`;
          el.appendChild(pageFooter);

          pageElements.push(el);
        }

        const pageFlip = new PageFlip(host, {
          width: baseWidth,
          height: baseHeight,
          size: 'fixed',
          minWidth: 260,
          maxWidth: 520,
          minHeight: 340,
          maxHeight: 720,
          maxShadowOpacity: 0.45,
          showCover: true,
          mobileScrollSupport: true,
          flippingTime: 650,
          usePortrait: true,
        });

        const syncSpreadSize = () => {
          const isPortrait = pageFlip.getOrientation() === 'portrait';
          setNaturalSize({
            width: isPortrait ? baseWidth : baseWidth * 2,
            height: baseHeight,
          });
        };

        pageFlip.on('init', syncSpreadSize);
        pageFlip.on('changeOrientation', syncSpreadSize);
        pageFlip.loadFromHTML(pageElements);
        syncSpreadSize();

        pageFlip.on('flip', (evt) => {
          const idx = typeof evt.data === 'number' ? evt.data : Number(evt.data) || 0;
          const nextPageNum = idx + 1;
          setCurrentPage(nextPageNum);
          setPageInput(String(nextPageNum));
          warmPageWindow(nextPageNum, cancelled);
        });

        flipRef.current = pageFlip;
        setLoadingPdf(false);
        warmPageWindow(1, cancelled);
      } catch (err) {
        if (!cancelled.value) {
          setRenderError(
            err instanceof Error ? err.message : 'Gagal merender dokumen PDF menjadi Flipbook.'
          );
          setLoadingPdf(false);
        }
      }
    };

    void init();

    return () => {
      cancelled.value = true;
      try {
        flipRef.current?.destroy();
      } catch {
        // ignore PageFlip cleanup race
      }
      flipRef.current = null;
      void pdfDocRef.current?.cleanup();
      pdfDocRef.current = null;
    };
  }, [pdfData, title, warmPageWindow]);

  useEffect(() => {
    const cancelled = { value: false };
    if (showPageList && pdfDocRef.current) {
      const limit = Math.min(pdfDocRef.current.numPages, 24);
      for (let p = 1; p <= limit; p += 1) {
        void renderPageToImage(p, cancelled);
      }
    }
    return () => {
      cancelled.value = true;
    };
  }, [showPageList, renderPageToImage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        flipRef.current?.flipNext();
      } else if (e.key === 'ArrowLeft') {
        flipRef.current?.flipPrev();
      } else if (e.key === '+' || e.key === '=') {
        onZoomChange((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))));
      } else if (e.key === '-') {
        onZoomChange((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))));
      } else if (e.key === '0') {
        onZoomChange(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onZoomChange]);

  const handleJumpPage = (target: number) => {
    const clamped = Math.min(Math.max(1, target), Math.max(1, numPages));
    const distance = Math.abs(clamped - currentPage);
    setCurrentPage(clamped);
    setPageInput(String(clamped));
    warmPageWindow(clamped, cancelledRef.current);
    if (distance > 4) {
      flipRef.current?.turnToPage(clamped - 1);
    } else {
      flipRef.current?.flip(clamped - 1);
    }
  };

  if (renderError) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-red-300 bg-red-50 p-6 text-center text-xs text-red-800 space-y-2">
          <div className="font-mono font-bold uppercase">Flipbook Gagal Dimuat</div>
          <p>{renderError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Drawer Thumbnail Halaman */}
      {showPageList && numPages > 0 && (
        <aside
          className={`h-full min-h-0 w-56 shrink-0 overflow-y-auto border-r p-3 space-y-2 ${
            nightMode ? 'border-zinc-800 bg-zinc-900' : 'border-zinc-200 bg-white'
          }`}
          aria-label="Daftar halaman flipbook"
        >
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1">
            Halaman ({numPages})
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleJumpPage(p)}
                className={`group rounded-xl border p-1.5 text-center transition cursor-pointer ${
                  currentPage === p
                    ? 'border-[#DC171F] ring-2 ring-[#DC171F]/25'
                    : nightMode
                      ? 'border-zinc-700 hover:border-zinc-500'
                      : 'border-zinc-200 hover:border-zinc-400'
                }`}
              >
                <div className="aspect-[3/4] overflow-hidden rounded-lg bg-zinc-100 flex items-center justify-center">
                  {thumbnails[p] ? (
                    <img src={thumbnails[p]} alt={`Hal ${p}`} className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-mono text-[10px] text-zinc-400">{p}</span>
                  )}
                </div>
                <span className="mt-1 block font-mono text-[10px] font-bold">Hal. {p}</span>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Main 3D Flipbook Stage */}
      <div
        className="relative flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden"
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.1 : -0.1;
            onZoomChange((z) =>
              Math.min(2.5, Math.max(0.5, Number((z + delta).toFixed(2))))
            );
          }
        }}
      >
        {loadingPdf && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/25 backdrop-blur-xs">
            <Loader2 className="h-7 w-7 animate-spin text-[#CCFF00]" />
            <span className="rounded-full bg-[#18181B] px-4 py-1.5 font-mono text-xs font-bold text-white">
              Menyiapkan halaman Flipbook...
            </span>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-6 flex">
          <div
            className="m-auto shrink-0 transition-[width,height] duration-150"
            style={
              naturalSize
                ? {
                    width: `${Math.round(naturalSize.width * zoomScale)}px`,
                    height: `${Math.round(naturalSize.height * zoomScale)}px`,
                  }
                : { width: '100%', maxWidth: '940px' }
            }
          >
            <div
              className="transition-transform duration-150"
              style={
                naturalSize
                  ? {
                      width: `${naturalSize.width}px`,
                      height: `${naturalSize.height}px`,
                      transform: `scale(${zoomScale})`,
                      transformOrigin: 'top left',
                    }
                  : {
                      transform: `scale(${zoomScale})`,
                      transformOrigin: 'top center',
                    }
              }
            >
              <div
                ref={stageRef}
                className={`w-full max-w-[940px] flex justify-center ${
                  nightMode ? 'brightness-90 contrast-105' : ''
                }`}
              />
            </div>
          </div>
        </div>

        <FlipbookControlsBar
          nightMode={nightMode}
          currentPage={currentPage}
          numPages={numPages}
          pageInput={pageInput}
          onPageInputChange={setPageInput}
          onJumpPage={handleJumpPage}
          onPrev={() => flipRef.current?.flipPrev()}
          onNext={() => flipRef.current?.flipNext()}
          onTogglePageList={onTogglePageList}
        />
      </div>
    </div>
  );
}
