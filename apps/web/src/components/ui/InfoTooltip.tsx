import { HelpCircle, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

interface InfoTooltipProps {
  title?: string;
  description: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
}

/**
 * Accessible inline info tooltip (`?`) supporting hover, click/tap, Escape, and outside-click dismiss.
 */
export function InfoTooltip({
  title,
  description,
  align = 'left',
  className = '',
}: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const posClass =
    align === 'right'
      ? 'right-0'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'left-0';

  return (
    <span
      ref={wrapRef}
      className={`relative inline-flex items-center align-middle ${className}`}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`Info ${title ?? 'penjelasan'}`}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onMouseEnter={() => setOpen(true)}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-zinc-400 hover:text-[#DC171F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DC171F] cursor-pointer transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`absolute top-full mt-1.5 ${posClass} z-50 w-64 sm:w-72 p-3 rounded-xl bg-[#18181B] text-white border border-zinc-700 shadow-xl text-left normal-case tracking-normal font-sans font-normal leading-relaxed`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <span className="flex items-start justify-between gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold uppercase text-[#CCFF00]">
              {title ?? 'Penjelasan'}
            </span>
            <button
              type="button"
              aria-label="Tutup info"
              onClick={() => setOpen(false)}
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
          <span className="block text-[11px] text-zinc-200">{description}</span>
        </span>
      )}
    </span>
  );
}
