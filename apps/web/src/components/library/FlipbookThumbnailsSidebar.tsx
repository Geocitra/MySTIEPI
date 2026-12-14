interface FlipbookThumbnailsSidebarProps {
  numPages: number;
  currentPage: number;
  nightMode: boolean;
  thumbnails: Record<number, string>;
  onJumpPage: (page: number) => void;
}

export function FlipbookThumbnailsSidebar({
  numPages,
  currentPage,
  nightMode,
  thumbnails,
  onJumpPage,
}: FlipbookThumbnailsSidebarProps) {
  return (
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
            onClick={() => onJumpPage(p)}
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
  );
}
