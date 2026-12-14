interface RbvWatermarkOverlayProps {
  label: string;
}

export function RbvWatermarkOverlay({ label }: RbvWatermarkOverlayProps) {
  const stamps = Array.from({ length: 12 }, (_, i) => i);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 flex flex-wrap items-center justify-around gap-12 overflow-hidden opacity-[0.09] select-none"
    >
      {stamps.map((idx) => (
        <span
          key={idx}
          className="-rotate-24 font-mono text-xs sm:text-sm font-extrabold uppercase tracking-widest text-zinc-800 whitespace-nowrap"
        >
          {label} • STIEPI RBV
        </span>
      ))}
    </div>
  );
}
