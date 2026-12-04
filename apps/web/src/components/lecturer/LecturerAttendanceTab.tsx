import type { PresensiStatus } from '@mystiepi/shared';
import { Lock, Play, Radio, Save, StopCircle, Users } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { lecturerApi, type SesiAttendanceRosterResult } from '../../lib/lecturerApi';
import type { LiveSessionItem, SesiKuliahItem } from '../../lib/studentApi';

interface LecturerAttendanceTabProps {
  kelasId: string;
  sesiList: SesiKuliahItem[];
  onRefreshClass: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

const STATUS_BUTTONS: ReadonlyArray<{ value: PresensiStatus; label: string; activeClass: string }> = [
  { value: 'hadir', label: 'Hadir', activeClass: 'bg-emerald-600 text-white' },
  { value: 'terlambat', label: 'Telat', activeClass: 'bg-amber-600 text-white' },
  { value: 'izin', label: 'Izin', activeClass: 'bg-blue-600 text-white' },
  { value: 'sakit', label: 'Sakit', activeClass: 'bg-violet-600 text-white' },
  { value: 'alpha', label: 'Alpha', activeClass: 'bg-red-600 text-white' },
];

export function LecturerAttendanceTab({
  kelasId,
  sesiList,
  onRefreshClass,
  onError,
  onNotice,
}: LecturerAttendanceTabProps) {
  const [selectedSesiId, setSelectedSesiId] = useState(sesiList[0]?.id ?? '');
  const [rosterData, setRosterData] = useState<SesiAttendanceRosterResult | null>(null);
  const [liveSessions, setLiveSessions] = useState<LiveSessionItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [pinInput, setPinInput] = useState('');
  const [markAlphaOnClose, setMarkAlphaOnClose] = useState(true);
  const [bapSummary, setBapSummary] = useState('');
  const [liveJudul, setLiveJudul] = useState('');

  useEffect(() => {
    if (sesiList.length > 0 && !sesiList.some((s) => s.id === selectedSesiId)) {
      setSelectedSesiId(sesiList[0].id);
    }
  }, [sesiList, selectedSesiId]);

  const loadRosterAndLive = useCallback(async () => {
    if (!selectedSesiId) return;
    setLoading(true);
    try {
      const [rRes, lRes] = await Promise.all([
        lecturerApi.getSesiPresensiRoster(selectedSesiId),
        lecturerApi.listLiveSessions(kelasId),
      ]);
      setRosterData(rRes.data);
      setBapSummary(rRes.data.sesi.bapSummary ?? '');
      setPinInput(rRes.data.sesi.attendancePin ?? '');
      setLiveSessions(lRes.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar hadir sesi');
    } finally {
      setLoading(false);
    }
  }, [kelasId, selectedSesiId, onError]);

  useEffect(() => {
    void loadRosterAndLive();
  }, [loadRosterAndLive]);

  const handleOpenNow = async () => {
    if (!selectedSesiId) return;
    onError(null);
    onNotice(null);
    try {
      await lecturerApi.controlSesiAttendance(selectedSesiId, {
        action: 'open_now',
        ...(pinInput.trim() ? { pin: pinInput.trim() } : {}),
        mark_alpha: false,
      });
      onNotice(
        pinInput.trim()
          ? `Presensi sesi dinyalakan dengan PIN ${pinInput.trim().toUpperCase()}.`
          : 'Presensi sesi berhasil dinyalakan sekarang.'
      );
      await Promise.all([loadRosterAndLive(), onRefreshClass()]);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuka presensi sesi');
    }
  };

  const handleCloseNow = async () => {
    if (!selectedSesiId) return;
    onError(null);
    onNotice(null);
    try {
      const res = await lecturerApi.controlSesiAttendance(selectedSesiId, {
        action: 'close_now',
        mark_alpha: markAlphaOnClose,
      });
      onNotice(
        markAlphaOnClose
          ? `Presensi sesi ditutup. ${res.data.marked_alpha_count} mahasiswa yang belum absen ditandai Alpha.`
          : 'Presensi sesi berhasil ditutup.'
      );
      await Promise.all([loadRosterAndLive(), onRefreshClass()]);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menutup presensi sesi');
    }
  };

  const handleManualStatus = async (mahasiswaId: string, status: PresensiStatus) => {
    if (!selectedSesiId) return;
    onError(null);
    try {
      await lecturerApi.recordPresensiManual(kelasId, {
        sesi_id: selectedSesiId,
        mahasiswa_id: mahasiswaId,
        status,
      });
      onNotice(`Status kehadiran diperbarui menjadi ${status.toUpperCase()}.`);
      await loadRosterAndLive();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengubah status presensi');
    }
  };

  const handleSaveBap = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSesiId) return;
    onError(null);
    onNotice(null);
    try {
      await lecturerApi.saveSesiBap(selectedSesiId, { bap_summary: bapSummary });
      onNotice('Berita Acara Perkuliahan (BAP) & bukti mengajar tersimpan.');
      await loadRosterAndLive();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan BAP');
    }
  };

  const handleStartLive = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSesiId || !liveJudul.trim()) return;
    onError(null);
    onNotice(null);
    try {
      await lecturerApi.createLiveSession(kelasId, {
        sesi_id: selectedSesiId,
        judul: liveJudul.trim(),
        scheduled_at: new Date(),
      });
      setLiveJudul('');
      onNotice('Sesi Live Con-Call dibuat & siap diikuti mahasiswa (auto-absen saat join).');
      await loadRosterAndLive();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memulai Live Con-Call');
    }
  };

  const handleEndLive = async (sessionId: string) => {
    onError(null);
    try {
      await lecturerApi.endLiveSession(sessionId);
      onNotice('Sesi Live Con-Call telah diakhiri.');
      await loadRosterAndLive();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengakhiri Live Con-Call');
    }
  };

  if (sesiList.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 text-sm text-zinc-600">
        Buat minimal satu sesi kuliah di tab <strong>Sesi &amp; Bahan Ajar RBV</strong> terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Session Selector & Live Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-lg uppercase">
              Kontrol Buka/Tutup Presensi
            </h2>
            <select
              value={selectedSesiId}
              onChange={(e) => setSelectedSesiId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-medium"
            >
              {sesiList.map((s) => (
                <option key={s.id} value={s.id}>
                  Pertemuan {s.pertemuanKe}: {s.judul}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                PIN Presensi Opsional (4-10 karakter)
              </label>
              <input
                type="text"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Kosongkan jika tanpa PIN"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-mono"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={markAlphaOnClose}
                  onChange={(e) => setMarkAlphaOnClose(e.target.checked)}
                />
                <span>Otomatis tandai Alpha yang belum absen saat tutup</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void handleOpenNow()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold uppercase hover:bg-emerald-700 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" /> Buka Presensi Sekarang
            </button>
            <button
              type="button"
              onClick={() => void handleCloseNow()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-red-600 text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" /> Tutup Presensi
            </button>
          </div>

          {rosterData?.sesi && (
            <div className="text-[11px] font-mono text-zinc-500 pt-1">
              Jadwal saat ini:{' '}
              {rosterData.sesi.unlockAt
                ? new Date(rosterData.sesi.unlockAt).toLocaleString('id-ID')
                : 'Belum diatur'}{' '}
              {rosterData.sesi.lockAt
                ? `s/d ${new Date(rosterData.sesi.lockAt).toLocaleString('id-ID')}`
                : '• Terbuka'}
              {rosterData.sesi.attendancePin ? ` • PIN Aktif: ${rosterData.sesi.attendancePin}` : ''}
            </div>
          )}
        </div>

        {/* Live Con-Call Control */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-lg uppercase">
              Live Con-Call (Auto-Absen)
            </h2>
          </div>
          <form onSubmit={handleStartLive} className="flex gap-2">
            <input
              type="text"
              required
              value={liveJudul}
              onChange={(e) => setLiveJudul(e.target.value)}
              placeholder="Judul sesi webinar / con-call..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase hover:bg-blue-700 cursor-pointer"
            >
              Buat Live
            </button>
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
                    <div className="font-mono text-[10px] uppercase text-zinc-500">
                      Status: {ls.status}
                    </div>
                  </div>
                  {ls.status !== 'ended' && (
                    <button
                      type="button"
                      onClick={() => void handleEndLive(ls.id)}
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
      </div>

      {/* Roster Mahasiswa */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#18181B]" />
            <h2 className="font-display font-extrabold text-lg uppercase">
              Daftar Hadir Mahasiswa (Manual Override)
            </h2>
          </div>
          <span className="font-mono text-xs text-zinc-500">
            {rosterData?.roster.length ?? 0} mahasiswa terdaftar
          </span>
        </div>

        {loading ? (
          <div className="py-6 text-center font-mono text-xs text-zinc-500">
            Memuat daftar hadir mahasiswa...
          </div>
        ) : !rosterData || rosterData.roster.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada mahasiswa berstatus KRS approved.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[11px] uppercase text-zinc-500">
                  <th className="py-2.5 pr-4">Mahasiswa</th>
                  <th className="py-2.5 pr-4">Status Saat Ini</th>
                  <th className="py-2.5">Ubah Status Manual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {rosterData.roster.map((row) => {
                  const p = row.presensi;
                  return (
                    <tr key={row.mahasiswa_id}>
                      <td className="py-3 pr-4">
                        <div className="font-bold text-[#18181B]">{row.nama_lengkap}</div>
                        <div className="font-mono text-[11px] text-zinc-500">NIM {row.nim}</div>
                      </td>
                      <td className="py-3 pr-4">
                        {p ? (
                          <div className="space-y-0.5">
                            <span className="font-mono font-bold uppercase text-[#18181B]">
                              {p.status}
                              {p.status === 'terlambat' ? ` (${p.lateMinutes} mnt)` : ''}
                            </span>
                            <div className="font-mono text-[10px] text-zinc-500">
                              {new Date(p.recordedAt).toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}{' '}
                              • {p.sumber}
                            </div>
                          </div>
                        ) : (
                          <span className="font-mono text-[11px] text-zinc-400">Belum Absen</span>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {STATUS_BUTTONS.map((btn) => (
                            <button
                              key={btn.value}
                              type="button"
                              onClick={() => void handleManualStatus(row.mahasiswa_id, btn.value)}
                              className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                                p?.status === btn.value
                                  ? btn.activeClass
                                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
                              }`}
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Berita Acara Perkuliahan (BAP) */}
      <form
        onSubmit={handleSaveBap}
        className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-extrabold text-lg uppercase">
            Berita Acara Perkuliahan (BAP) — Bukti Mengajar Dosen
          </h2>
          {rosterData?.sesi.bapRecordedAt && (
            <span className="font-mono text-[11px] text-emerald-700 font-bold">
              Tersimpan: {new Date(rosterData.sesi.bapRecordedAt).toLocaleString('id-ID')}
            </span>
          )}
        </div>
        <textarea
          required
          rows={3}
          value={bapSummary}
          onChange={(e) => setBapSummary(e.target.value)}
          placeholder="Catat ringkasan materi yang disampaikan, metode perkuliahan, dan catatan evaluasi kelas (min. 10 karakter)..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" /> Simpan BAP Mengajar
        </button>
      </form>
    </div>
  );
}
