import { ExternalLink, Radio, StopCircle } from 'lucide-react';
import type { FormEvent } from 'react';
import type { LiveSessionItem } from '../../lib/studentApi';
import { formatLiveStatus } from '../../lib/uiLabels';

interface LecturerAttendanceLiveCardProps {
  liveJudul: string;
  onChangeLiveJudul: (value: string) => void;
  liveExternalUrl: string;
  onChangeLiveExternalUrl: (value: string) => void;
  liveSessions: LiveSessionItem[];
  onStartLive: (e: FormEvent) => void;
  onEndLive: (sessionId: string) => void;
}

export function LecturerAttendanceLiveCard({
  liveJudul,
  onChangeLiveJudul,
  liveExternalUrl,
  onChangeLiveExternalUrl,
  liveSessions,
  onStartLive,
  onEndLive,
}: LecturerAttendanceLiveCardProps) {
  return (
    <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Radio className="w-4 h-4 text-[#DC171F]" />
        <h2 className="font-display font-extrabold text-lg uppercase">
          Live Con-Call (Auto-Absen)
        </h2>
      </div>
      <form onSubmit={onStartLive} className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            required
            value={liveJudul}
            onChange={(e) => onChangeLiveJudul(e.target.value)}
            placeholder="Judul sesi webinar / con-call..."
            className="flex-1 px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer shrink-0"
          >
            Buat Live
          </button>
        </div>
        <input
          type="url"
          value={liveExternalUrl}
          onChange={(e) => onChangeLiveExternalUrl(e.target.value)}
          placeholder="Tautan Zoom/Meet eksternal (opsional jika memakai Zoom/Google Meet)"
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
      </form>
      <div className="space-y-2 max-h-36 overflow-y-auto">
        {liveSessions.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada sesi Live Con-Call di kelas ini.</p>
        ) : (
          liveSessions.map((ls) => (
            <div
              key={ls.id}
              className="p-2.5 rounded-xl bg-[#F7F5F0] flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-bold truncate">{ls.judul}</div>
                <div className="font-mono text-[10px] uppercase text-zinc-500 flex flex-wrap items-center gap-2">
                  <span>Status: {formatLiveStatus(ls.status)}</span>
                  {ls.externalJoinUrl && (
                    <a
                      href={ls.externalJoinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#DC171F] hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" /> Link Meeting
                    </a>
                  )}
                </div>
              </div>
              {ls.status !== 'ended' && (
                <button
                  type="button"
                  onClick={() => onEndLive(ls.id)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 text-red-700 font-mono text-[10px] font-bold uppercase hover:bg-red-200 cursor-pointer shrink-0"
                >
                  <StopCircle className="w-3 h-3" /> Akhiri
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
