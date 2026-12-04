import { CheckCircle2, ClipboardList, FileText, Timer, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { downloadAuthenticatedFile } from '../../../lib/api';
import { studentApi, type SesiKuliahItem } from '../../../lib/studentApi';
import { useStudentClassContext } from '../StudentClassLayout';

function formatCountdown(diffMs: number): string {
  if (diffMs <= 0) return '00d';
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}j ${mins}m ${secs}d`;
  if (mins > 0) return `${mins}m ${secs}d`;
  return `${secs}d`;
}

export function StudentSesiSection() {
  const { kelasId, sesiList, presensi, setPresensi, setError, setNotice } =
    useStudentClassContext();
  const navigate = useNavigate();

  const [activeSesiId, setActiveSesiId] = useState<string | null>(() =>
    sesiList.length > 0 ? sesiList[0].id : null
  );
  const [pinBySesi, setPinBySesi] = useState<Record<string, string>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const presensiBySesi = new Map((presensi?.records ?? []).map((r) => [r.sesiId, r]));
  const recordedSesiSet = new Set(presensiBySesi.keys());

  const getSessionWindow = (s: SesiKuliahItem) => {
    const openBeforeMin = presensi?.policy?.attendance_open_before_min ?? 15;
    const toleranceMin = presensi?.policy?.attendance_tolerance_min ?? 15;
    const unlockMs = s.unlockAt ? new Date(s.unlockAt).getTime() : null;
    const lockMs = s.lockAt ? new Date(s.lockAt).getTime() : null;

    if (!unlockMs && !lockMs) {
      return { state: 'unscheduled' as const, opensAt: null, lateAfterAt: null, closesAt: null };
    }
    const isSync = s.deliveryMode !== 'ONLINE_ASYNC';
    const opensAt = unlockMs ? new Date(unlockMs - (isSync ? openBeforeMin * 60_000 : 0)) : null;
    const lateAfterAt = unlockMs && isSync ? new Date(unlockMs + toleranceMin * 60_000) : null;
    const closesAt = lockMs ? new Date(lockMs) : null;

    if (opensAt && nowMs < opensAt.getTime()) {
      return { state: 'not_open' as const, opensAt, lateAfterAt, closesAt };
    }
    if (lockMs && nowMs > lockMs) {
      return { state: 'closed' as const, opensAt, lateAfterAt, closesAt };
    }
    if (lateAfterAt && nowMs > lateAfterAt.getTime()) {
      return { state: 'open_late' as const, opensAt, lateAfterAt, closesAt };
    }
    return { state: 'open_ontime' as const, opensAt, lateAfterAt, closesAt };
  };

  const handlePresensi = async (sesiId: string) => {
    setError(null);
    setNotice(null);
    try {
      await studentApi.recordPresensi(kelasId, sesiId, pinBySesi[sesiId]);
      setNotice('Presensi kehadiran berhasil dicatat.');
      const pRes = await studentApi.getMyPresensi(kelasId);
      setPresensi(pRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat presensi');
    }
  };

  return (
    <div className="space-y-4">
      {sesiList.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-white border border-zinc-200 rounded-2xl p-3">
          <button
            type="button"
            onClick={() => setActiveSesiId(null)}
            className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
              activeSesiId === null
                ? 'bg-[#18181B] text-white'
                : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            Semua ({sesiList.length})
          </button>
          {sesiList.map((s) => {
            const done = recordedSesiSet.has(s.id);
            const selected = activeSesiId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSesiId(s.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                  selected
                    ? 'bg-[#1D4ED8] text-white'
                    : done
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {done && <CheckCircle2 className="w-3 h-3" />}
                <span>Sesi {s.pertemuanKe}</span>
              </button>
            );
          })}
        </div>
      )}

      {sesiList.length === 0 ? (
        <p className="text-sm text-zinc-500">Belum ada sesi kuliah dijadwalkan.</p>
      ) : (
        sesiList
          .filter((s) => activeSesiId === null || s.id === activeSesiId)
          .map((s) => {
            const rec = presensiBySesi.get(s.id);
            const win = getSessionWindow(s);
            return (
              <div
                key={s.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F5F0]">
                      Pertemuan {s.pertemuanKe}
                    </span>
                    <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8]">
                      {s.deliveryMode}
                    </span>
                    {!rec && win.state === 'open_late' && (
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        Jendela Terlambat
                      </span>
                    )}
                    {!rec && win.state === 'closed' && (
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-700">
                        Presensi Ditutup
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-base">{s.judul}</h3>
                  <div className="text-xs text-zinc-600 space-y-1">
                    <p>
                      {win.opensAt
                        ? `Buka: ${win.opensAt.toLocaleString('id-ID')}`
                        : 'Terbuka fleksibel (tanpa jadwal kunci)'}
                      {win.lateAfterAt
                        ? ` • Batas Tepat Waktu: ${win.lateAfterAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
                        : ''}
                      {win.closesAt
                        ? ` • Tenggat Tutup (Auto-Alpha): ${win.closesAt.toLocaleString('id-ID')}`
                        : ''}
                    </p>
                    {!rec && win.state === 'not_open' && win.opensAt && (
                      <div className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-zinc-600">
                        <Timer className="w-3.5 h-3.5" /> Dibuka dalam{' '}
                        {formatCountdown(win.opensAt.getTime() - nowMs)}
                      </div>
                    )}
                    {!rec && win.state === 'open_ontime' && (win.lateAfterAt || win.closesAt) && (
                      <div className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-700">
                        <Timer className="w-3.5 h-3.5" />
                        {win.lateAfterAt
                          ? `Sisa tepat waktu: ${formatCountdown(win.lateAfterAt.getTime() - nowMs)}`
                          : `Sisa waktu presensi: ${formatCountdown(win.closesAt!.getTime() - nowMs)}`}
                      </div>
                    )}
                    {!rec && win.state === 'open_late' && win.closesAt && (
                      <div className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-amber-700">
                        <Timer className="w-3.5 h-3.5" /> Sisa sebelum ditutup &amp; Alpha:{' '}
                        {formatCountdown(win.closesAt.getTime() - nowMs)}
                      </div>
                    )}
                    {s.deskripsi && <p className="text-zinc-500">{s.deskripsi}</p>}
                  </div>
                  {((s.bahanAjars && s.bahanAjars.length > 0) ||
                    (s.tugasList && s.tugasList.length > 0)) && (
                    <div className="pt-2 flex flex-wrap gap-2">
                      {s.bahanAjars?.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() =>
                            void downloadAuthenticatedFile(b.fileUrl, b.judul).catch((err) =>
                              setError(
                                err instanceof Error ? err.message : 'Gagal mengunduh materi'
                              )
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-zinc-200 text-[11px] font-medium text-[#18181B] hover:border-[#1D4ED8] cursor-pointer"
                        >
                          <FileText className="w-3 h-3 text-[#1D4ED8]" />
                          <span>{b.judul}</span>
                        </button>
                      ))}
                      {s.tugasList?.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => navigate(`/dashboard/kelas/${kelasId}/tugas`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                        >
                          <ClipboardList className="w-3 h-3 text-amber-700" />
                          <span>Tugas: {t.judul}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {rec ? (
                  rec.status === 'alpha' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-100 text-red-700 font-mono text-xs font-bold uppercase">
                        <XCircle className="w-4 h-4" /> ALPHA (Tidak Hadir)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/dashboard/kelas/${kelasId}/izin?targetType=sesi&targetId=${s.id}`
                          )
                        }
                        className="px-3.5 py-1.5 rounded-full border border-red-300 bg-red-50 text-red-700 font-mono text-[11px] font-bold uppercase hover:bg-red-100 cursor-pointer"
                      >
                        Ajukan Izin
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold ${
                        rec.status === 'terlambat' ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {rec.status === 'terlambat'
                        ? `Telat ${rec.lateMinutes ?? 0} menit (${new Date(rec.recordedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})`
                        : `${rec.status.toUpperCase()} (${new Date(rec.recordedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})`}
                    </span>
                  )
                ) : win.state === 'not_open' ? (
                  <button
                    type="button"
                    disabled
                    className="px-4 py-2 rounded-full bg-zinc-200 text-zinc-500 font-mono text-xs font-bold uppercase cursor-not-allowed"
                  >
                    Belum Dibuka
                  </button>
                ) : win.state === 'closed' ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/dashboard/kelas/${kelasId}/izin?targetType=sesi&targetId=${s.id}`)
                    }
                    className="px-4 py-2 rounded-full border border-red-300 bg-red-50 text-red-700 font-mono text-xs font-bold uppercase hover:bg-red-100 cursor-pointer"
                  >
                    Ajukan Izin
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {s.requires_pin && (
                      <input
                        type="text"
                        value={pinBySesi[s.id] ?? ''}
                        onChange={(e) =>
                          setPinBySesi((prev) => ({ ...prev, [s.id]: e.target.value }))
                        }
                        placeholder="PIN Sesi"
                        className="w-28 px-3 py-2 rounded-full bg-[#F7F5F0] border border-zinc-300 font-mono text-xs"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => void handlePresensi(s.id)}
                      className={`px-4 py-2 rounded-full text-white font-mono text-xs font-bold uppercase cursor-pointer ${
                        win.state === 'open_late'
                          ? 'bg-amber-600 hover:bg-amber-700'
                          : 'bg-[#18181B] hover:bg-zinc-800'
                      }`}
                    >
                      {win.state === 'open_late' ? 'Catat Presensi (Telat)' : 'Catat Presensi'}
                    </button>
                  </div>
                )}
              </div>
            );
          })
      )}
    </div>
  );
}
