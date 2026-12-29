import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { WalkthroughGuide, WalkthroughStep } from '../../config/walkthroughTypes';

interface GuidedWalkthroughProps {
  guide: WalkthroughGuide | null;
  open: boolean;
  onClose: () => void;
}

function getTargetRect(selector?: string): DOMRect | null {
  if (!selector || typeof document === 'undefined') return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  return el.getBoundingClientRect();
}

export function GuidedWalkthrough({ guide, open, onClose }: GuidedWalkthroughProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [visibleSteps, setVisibleSteps] = useState<WalkthroughStep[]>(() => guide?.steps ?? []);

  useEffect(() => {
    if (!open || !guide) {
      setVisibleSteps([]);
      return;
    }
    setStepIdx(0);
    const matched = guide.steps.filter((s) => {
      if (!s.target || typeof document === 'undefined') return true;
      return Boolean(document.querySelector(s.target));
    });
    setVisibleSteps(matched.length > 0 ? matched : guide.steps);
  }, [open, guide]);

  const currentStep = visibleSteps[stepIdx] ?? null;

  useEffect(() => {
    if (!open || !currentStep) return;
    if (currentStep.target && typeof document !== 'undefined') {
      const el = document.querySelector(currentStep.target);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    const updateRect = () => setRect(getTargetRect(currentStep.target));
    updateRect();
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [open, currentStep]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setStepIdx((prev) => (prev + 1 < visibleSteps.length ? prev + 1 : prev));
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((prev) => (prev > 0 ? prev - 1 : 0));
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, visibleSteps.length, onClose]);

  const handleFinish = () => {
    if (guide) {
      try {
        localStorage.setItem(`mystiepi_tour_seen_${guide.id}`, '1');
      } catch {
        // Abaikan error localStorage
      }
    }
    onClose();
  };

  if (!open || !guide || !currentStep) return null;

  const isLast = stepIdx >= visibleSteps.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Panduan ${guide.pageTitle}`}
    >
      {rect && rect.width > 0 && rect.height > 0 && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none rounded-2xl border-2 border-[#CCFF00] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] transition-all duration-200"
          style={{
            top: Math.max(4, rect.top - 6),
            left: Math.max(4, rect.left - 6),
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        />
      )}

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-zinc-200 shadow-2xl p-5 space-y-4 text-[#18181B]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#18181B] text-[#CCFF00] flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                Panduan Halaman • Langkah {stepIdx + 1} / {visibleSteps.length}
              </div>
              <h3 className="font-display font-extrabold text-base uppercase leading-tight">
                {currentStep.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup panduan"
            onClick={handleFinish}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-[#18181B] hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
          {currentStep.description}
        </p>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100">
          <button
            type="button"
            onClick={handleFinish}
            className="px-3 py-1.5 rounded-full text-zinc-500 hover:text-[#18181B] font-mono text-[11px] font-bold uppercase cursor-pointer"
          >
            Lewati
          </button>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((p) => p - 1)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-zinc-300 bg-white hover:bg-[#F7F5F0] font-mono text-[11px] font-bold uppercase cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Kembali
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? handleFinish() : setStepIdx((p) => p + 1))}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#18181B] hover:bg-zinc-800 text-white font-mono text-[11px] font-bold uppercase cursor-pointer"
            >
              <span>{isLast ? 'Selesai' : 'Lanjut'}</span>
              {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
