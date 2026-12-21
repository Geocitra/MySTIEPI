import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

interface BookPageTransitionOverlayProps {
  durationMs?: number;
}

export function BookPageTransitionOverlay({ durationMs = 650 }: BookPageTransitionOverlayProps) {
  const { pathname } = useLocation();
  const prevPathRef = useRef(pathname);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    setVisible(true);
  }, [pathname]);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [visible, durationMs]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Membuka halaman"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#F7F5F0]/55 backdrop-blur-sm pointer-events-none transition-opacity duration-200"
    >
      <style>{`
        @keyframes mystiepiBookFlip {
          0% { transform: rotateY(0deg); opacity: 0.95; }
          50% { transform: rotateY(-120deg); opacity: 1; }
          100% { transform: rotateY(-180deg); opacity: 0.85; }
        }
        .mystiepi-book-page {
          transform-origin: left center;
          animation: mystiepiBookFlip 0.32s ease-in-out infinite alternate;
        }
      `}</style>
      <div className="relative w-20 h-14 drop-shadow-md" style={{ perspective: '260px' }}>
        <svg
          viewBox="0 0 64 48"
          className="w-full h-full text-[#18181B]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6 8C6 6.895 6.895 6 8 6H30C31.105 6 32 6.895 32 8V40C32 41.105 31.105 42 30 42H8C6.895 42 6 41.105 6 40V8Z"
            fill="#F7F5F0"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M32 8C32 6.895 32.895 6 34 6H56C57.105 6 58 6.895 58 8V40C58 41.105 57.105 42 56 42H34C32.895 42 32 41.105 32 40V8Z"
            fill="#FFFFFF"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <line x1="12" y1="15" x2="26" y2="15" stroke="#A1A1AA" strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="22" x2="26" y2="22" stroke="#A1A1AA" strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="29" x2="22" y2="29" stroke="#DC171F" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="15" x2="52" y2="15" stroke="#A1A1AA" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="22" x2="52" y2="22" stroke="#A1A1AA" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div
          className="mystiepi-book-page absolute top-[7px] left-1/2 w-[30px] h-[40px] rounded-r bg-white border border-zinc-300 shadow-sm"
          aria-hidden="true"
        />
      </div>
      <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#18181B]">
        Membuka Halaman...
      </div>
    </div>
  );
}
