import { ExternalLink, Hand, Mic, MicOff, PhoneOff, Radio, Video, VideoOff } from 'lucide-react';
import { useState } from 'react';
import { formatLiveStatus } from '../../../lib/uiLabels';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentOnlineClassSection() {
  const { kelasInfo, liveSessions, handleJoinLive } = useStudentClassContext();
  const [inRoom, setInRoom] = useState(false);
  const [microphoneOn, setMicrophoneOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [joinedMeetingUrl, setJoinedMeetingUrl] = useState<string | null>(null);
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);

  const className = kelasInfo?.mataKuliah.namaMk ?? 'Ruang Kelas LMS';
  const activeOrScheduledLive = (liveSessions ?? []).filter((ls) => ls.status !== 'ended');

  const onJoinLiveSession = async (sessionId: string) => {
    if (!handleJoinLive) return;
    setJoiningSessionId(sessionId);
    try {
      const result = await handleJoinLive(sessionId);
      if (result?.external_join_url) {
        setJoinedMeetingUrl(result.external_join_url);
      }
    } finally {
      setJoiningSessionId(null);
    }
  };

  if (!inRoom) {
    return (
      <div className="space-y-4">
        {activeOrScheduledLive.length > 0 && (
          <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#DC171F]" />
                <h2 className="font-display font-extrabold text-lg uppercase">
                  Sesi Live Con-Call Kelas (Auto-Absen)
                </h2>
              </div>
              <span className="font-mono text-[10px] uppercase text-zinc-500">
                {activeOrScheduledLive.length} sesi aktif / terjadwal
              </span>
            </div>

            {joinedMeetingUrl && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
                <span>
                  Kehadiran otomatis sudah dicatat. Klik tautan berikut untuk membuka ruang meeting eksternal:
                </span>
                <a
                  href={joinedMeetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-700 text-white font-mono text-[11px] font-bold uppercase hover:bg-emerald-800"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Buka Meeting Eksternal
                </a>
              </div>
            )}

            <div className="space-y-2.5">
              {activeOrScheduledLive.map((ls) => (
                <div
                  key={ls.id}
                  className="rounded-2xl border border-zinc-200 bg-[#F7F5F0] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-sm text-[#18181B]">{ls.judul}</div>
                    <div className="font-mono text-[10px] uppercase text-zinc-500 flex flex-wrap items-center gap-2">
                      <span>Status: {formatLiveStatus(ls.status)}</span>
                      {ls.externalJoinUrl && (
                        <span className="text-emerald-700 font-bold">Tautan Meeting Eksternal Siap</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={joiningSessionId === ls.id}
                      onClick={() => void onJoinLiveSession(ls.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-[11px] font-bold uppercase hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      {joiningSessionId === ls.id ? 'Menghubungkan...' : 'Gabung & Catat Hadir'}
                    </button>
                    {ls.externalJoinUrl && (
                      <a
                        href={ls.externalJoinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-zinc-300 bg-white font-mono text-[11px] font-bold uppercase text-zinc-700 hover:bg-zinc-100"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Link Meeting
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                <Video className="h-3.5 w-3.5" />
                Ruang kelas tatap muka virtual
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold uppercase sm:text-3xl">
                {className}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
                Masuk ke ruang kelas untuk memeriksa kontrol kamera dan mikrofon perangkat Anda atau
                bergabung ke tautan sesi langsung yang dijadwalkan dosen.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInRoom(true)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#DC171F] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-700"
            >
              <Video className="h-4 w-4" />
              Masuk ke kelas online
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-3xl bg-[#111318] text-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            Ruang kelas virtual
          </span>
          <h2 className="mt-1 font-display text-lg font-extrabold uppercase sm:text-xl">
            {className}
          </h2>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-emerald-200">
          {activeOrScheduledLive.some((s) => s.status === 'live') ? 'SESI LIVE TERSEDIA' : 'SIAP BERGABUNG'}
        </span>
      </div>

      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-5">
        <article className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900">
          <div className="flex flex-col items-center text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-white/15 font-display text-xl font-bold">
              DP
            </span>
            <span className="mt-3 text-sm font-semibold">Dosen pengampu</span>
            <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-white/60">
              Video demo
            </span>
          </div>
          <span className="absolute bottom-3 left-3 rounded-lg bg-black/50 px-2.5 py-1.5 text-xs">
            Dosen pengampu
          </span>
        </article>

        <article className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-red-900 to-red-950">
          <div className="flex flex-col items-center text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-white/15 font-display text-xl font-bold">
              A
            </span>
            <span className="mt-3 text-sm font-semibold">Anda</span>
            <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-white/60">
              {cameraOn ? 'Kamera demo aktif' : 'Kamera dimatikan'}
            </span>
          </div>
          <span className="absolute bottom-3 left-3 rounded-lg bg-black/50 px-2.5 py-1.5 text-xs">
            Anda
          </span>
          <span className="absolute bottom-3 right-3 rounded-lg bg-black/50 p-2" aria-label={
            microphoneOn ? 'Mikrofon aktif' : 'Mikrofon dimatikan'
          }>
            {microphoneOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </span>
        </article>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 px-3 py-4 sm:gap-3 sm:px-5">
        <button
          type="button"
          aria-pressed={microphoneOn}
          onClick={() => setMicrophoneOn((value) => !value)}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wide transition-colors ${
            microphoneOn ? 'bg-white/15 text-white hover:bg-white/20' : 'bg-white text-[#18181B]'
          }`}
        >
          {microphoneOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          {microphoneOn ? 'Matikan mikrofon' : 'Nyalakan mikrofon'}
        </button>
        <button
          type="button"
          aria-pressed={cameraOn}
          onClick={() => setCameraOn((value) => !value)}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wide transition-colors ${
            cameraOn ? 'bg-white/15 text-white hover:bg-white/20' : 'bg-white text-[#18181B]'
          }`}
        >
          {cameraOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          {cameraOn ? 'Matikan kamera' : 'Nyalakan kamera'}
        </button>
        <button
          type="button"
          aria-pressed={handRaised}
          onClick={() => setHandRaised((value) => !value)}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wide transition-colors ${
            handRaised ? 'bg-amber-300 text-[#18181B]' : 'bg-white/15 text-white hover:bg-white/20'
          }`}
        >
          <Hand className="h-4 w-4" />
          {handRaised ? 'Turunkan tangan' : 'Angkat tangan'}
        </button>
        <button
          type="button"
          onClick={() => {
            setInRoom(false);
            setMicrophoneOn(false);
            setCameraOn(false);
            setHandRaised(false);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-red-700"
        >
          <PhoneOff className="h-4 w-4" />
          Keluar dari kelas
        </button>
      </div>
    </section>
  );
}
