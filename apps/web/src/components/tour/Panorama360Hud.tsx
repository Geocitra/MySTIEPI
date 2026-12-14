import {
  Compass,
  Maximize2,
  Minimize2,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PanoramaHotspot } from './Panorama360Viewer';

export interface ProjectedHotspot extends PanoramaHotspot {
  screenX: number;
  screenY: number;
}

interface Panorama360HudProps {
  webglSupported: boolean;
  loadingTex: boolean;
  projectedHotspots: ProjectedHotspot[];
  tag: string;
  headingDeg: number;
  autoRotate: boolean;
  isFullscreen: boolean;
  title: string;
  description: string;
  onSelectHotspot?: (targetSpotId: string) => void;
  onToggleAutoRotate: () => void;
  onAdjustZoom: (delta: number) => void;
  onResetView: () => void;
  onToggleFullscreen: () => void;
}

export function Panorama360Hud({
  webglSupported,
  loadingTex,
  projectedHotspots,
  tag,
  headingDeg,
  autoRotate,
  isFullscreen,
  title,
  description,
  onSelectHotspot,
  onToggleAutoRotate,
  onAdjustZoom,
  onResetView,
  onToggleFullscreen,
}: Panorama360HudProps) {
  return (
    <>
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35 pointer-events-none" />

      {loadingTex && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-xs pointer-events-none">
          <div className="px-4 py-2 rounded-full bg-black/75 border border-white/15 text-white font-mono text-xs flex items-center gap-2">
            <Compass className="w-4 h-4 animate-spin text-blue-400" />
            Memuat Ruang 360°...
          </div>
        </div>
      )}

      {webglSupported &&
        !loadingTex &&
        projectedHotspots.map((hs) => (
          <button
            key={hs.id}
            type="button"
            onClick={() => onSelectHotspot?.(hs.targetSpotId)}
            style={{
              left: `${hs.screenX}%`,
              top: `${hs.screenY}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute z-10 group inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 hover:bg-[#1D4ED8] text-[#18181B] hover:text-white border border-white/60 shadow-lg transition-colors cursor-pointer"
          >
            <span className="w-5 h-5 rounded-full bg-[#1D4ED8] group-hover:bg-white text-white group-hover:text-[#1D4ED8] flex items-center justify-center">
              <Navigation className="w-3 h-3" />
            </span>
            <span className="font-mono text-[11px] font-bold whitespace-nowrap">{hs.label}</span>
          </button>
        ))}

      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-black/65 backdrop-blur text-white font-mono text-[10px] font-bold uppercase border border-white/15">
            {tag}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur text-blue-200 font-mono text-[10px] font-bold border border-white/15">
            <Compass className="w-3.5 h-3.5" />
            {headingDeg}° • Drag 360° &amp; Atas/Bawah
          </span>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleAutoRotate}
            title={autoRotate ? 'Jeda Putar Otomatis' : 'Putar 360° Otomatis'}
            className="p-2 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur text-white border border-white/15 cursor-pointer"
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onAdjustZoom(-10)}
            title="Perbesar (Zoom In)"
            className="p-2 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur text-white border border-white/15 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAdjustZoom(10)}
            title="Perkecil (Zoom Out)"
            className="p-2 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur text-white border border-white/15 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            title="Reset Arah Pandang"
            className="p-2 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur text-white border border-white/15 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
            className="p-2 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur text-white border border-white/15 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      <div className="absolute bottom-5 left-5 right-5 text-white pointer-events-none">
        <h3 className="font-display font-extrabold text-xl sm:text-3xl">{title}</h3>
        <p className="text-xs sm:text-sm text-zinc-200 mt-1 max-w-2xl">{description}</p>
      </div>
    </>
  );
}
