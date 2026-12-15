import { Video, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchAuthenticatedBlobUrl } from '../../../lib/api';

function toVideoEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '');
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (host === 'youtube.com' || host === 'www.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      if (parsed.pathname.startsWith('/embed/')) return rawUrl;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${encodeURIComponent(id)}` : null;
    }
    if (host === 'drive.google.com') {
      return rawUrl.replace(/\/view(\?.*)?$/, '/preview');
    }
    return null;
  } catch {
    return null;
  }
}

interface VideoPlayerModalProps {
  title: string;
  fileUrl: string;
  onClose: () => void;
}

export function VideoPlayerModal({ title, fileUrl, onClose }: VideoPlayerModalProps) {
  const embedUrl = toVideoEmbedUrl(fileUrl);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (embedUrl) return;
    let active = true;
    let createdUrl: string | null = null;

    fetchAuthenticatedBlobUrl(fileUrl)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setBlobUrl(url);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memutar video');
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [embedUrl, fileUrl]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-zinc-700 bg-[#18181B] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <Video className="h-4 w-4 shrink-0 text-[#CCFF00]" />
            <h3 className="truncate font-display text-sm font-bold uppercase">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemutar video"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="aspect-video w-full bg-black flex items-center justify-center">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : error ? (
            <p className="px-4 text-xs text-red-400">{error}</p>
          ) : blobUrl ? (
            <video src={blobUrl} controls className="h-full w-full" />
          ) : (
            <p className="font-mono text-xs text-zinc-400">Memuat video pembelajaran...</p>
          )}
        </div>
      </div>
    </div>
  );
}
