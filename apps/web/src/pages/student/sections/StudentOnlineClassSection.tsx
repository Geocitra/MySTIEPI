import { Hand, Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react';
import { useState } from 'react';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentOnlineClassSection() {
  const { kelasInfo } = useStudentClassContext();
  const [inRoom, setInRoom] = useState(false);
  const [microphoneOn, setMicrophoneOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);

  const className = kelasInfo?.mataKuliah.namaMk ?? 'Ruang Kelas LMS';

  if (!inRoom) {
    return (
      <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
              <Video className="h-3.5 w-3.5" />
              Simulasi kelas online
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold uppercase sm:text-3xl">
              {className}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
              Ruang video demo untuk kelas ini. Nyalakan kamera atau mikrofon setelah masuk untuk
              melihat kontrol rapat.
            </p>
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              Ini hanya simulasi antarmuka. Belum terhubung ke Zoom, Google Meet, atau kamera dan
              mikrofon perangkat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInRoom(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1D4ED8] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-blue-700"
          >
            <Video className="h-4 w-4" />
            Masuk ke kelas online
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-3xl bg-[#111318] text-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-300">
            Ruang kelas · Simulasi
          </span>
          <h2 className="mt-1 font-display text-lg font-extrabold uppercase sm:text-xl">
            {className}
          </h2>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/10 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-amber-200">
          DEMO · TANPA KONEKSI MEETING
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

        <article className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900 to-indigo-950">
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
