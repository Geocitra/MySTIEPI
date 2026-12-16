import {
  BulkImportPresensiSchema,
  CreateLiveSessionSchema,
  PRESENSI_STATUSES,
  type PresensiStatus,
} from '@mystiepi/shared';
import { Lock, Play, Save } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  lecturerApi,
  type KelasAttendanceMatrixResult,
  type SesiAttendanceRosterResult,
} from '../../lib/lecturerApi';
import type { LiveSessionItem, SesiKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { LecturerAttendanceLiveCard } from './LecturerAttendanceLiveCard';
import { LecturerAttendanceMatrixCard } from './LecturerAttendanceMatrixCard';
import { LecturerAttendanceRosterCard } from './LecturerAttendanceRosterCard';

interface LecturerAttendanceTabProps {
  kelasId: string;
  sesiList: SesiKuliahItem[];
  onRefreshClass: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function LecturerAttendanceTab({
  kelasId,
  sesiList,
  onRefreshClass,
  onError,
  onNotice,
}: LecturerAttendanceTabProps) {
  const [selectedSesiId, setSelectedSesiId] = useState(sesiList[0]?.id ?? '');
  const [rosterData, setRosterData] = useState<SesiAttendanceRosterResult | null>(null);
  const [matrixData, setMatrixData] = useState<KelasAttendanceMatrixResult | null>(null);
  const [liveSessions, setLiveSessions] = useState<LiveSessionItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [pinInput, setPinInput] = useState('');
  const [markAlphaOnClose, setMarkAlphaOnClose] = useState(true);
  const [bapSummary, setBapSummary] = useState('');
  const [liveJudul, setLiveJudul] = useState('');
  const [liveExternalUrl, setLiveExternalUrl] = useState('');
  const [bulkUploading, setBulkUploading] = useState(false);

  useEffect(() => {
    if (sesiList.length > 0 && !sesiList.some((s) => s.id === selectedSesiId)) {
      setSelectedSesiId(sesiList[0].id);
    }
  }, [sesiList, selectedSesiId]);

  const loadRosterAndLive = useCallback(async () => {
    if (!selectedSesiId) return;
    setLoading(true);
    try {
      const [rRes, lRes, mRes] = await Promise.all([
        lecturerApi.getSesiPresensiRoster(selectedSesiId),
        lecturerApi.listLiveSessions(kelasId),
        lecturerApi.getKelasPresensiMatrix(kelasId),
      ]);
      setRosterData(rRes.data);
      setBapSummary(rRes.data.sesi.bapSummary ?? '');
      setPinInput(rRes.data.sesi.attendancePin ?? '');
      setLiveSessions(lRes.data);
      setMatrixData(mRes.data);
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

  const handleManualStatus = async (
    mahasiswaId: string,
    status: PresensiStatus,
    overrideReason?: string
  ) => {
    if (!selectedSesiId) return;
    onError(null);
    try {
      await lecturerApi.recordPresensiManual(kelasId, {
        sesi_id: selectedSesiId,
        mahasiswa_id: mahasiswaId,
        status,
        ...(overrideReason ? { override_reason: overrideReason } : {}),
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
    const parsed = validateWithSchema(CreateLiveSessionSchema, {
      sesi_id: selectedSesiId,
      judul: liveJudul.trim(),
      scheduled_at: new Date(),
      ...(liveExternalUrl.trim() ? { external_join_url: liveExternalUrl.trim() } : {}),
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await lecturerApi.createLiveSession(kelasId, parsed.data);
      setLiveJudul('');
      setLiveExternalUrl('');
      onNotice('Sesi Live Con-Call dibuat & siap diikuti mahasiswa (auto-absen saat join).');
      await loadRosterAndLive();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memulai Live Con-Call');
    }
  };

  const handleDownloadClassMatrixCsv = () => {
    if (!matrixData) return;
    const sesiHeaders = matrixData.sessions.map((s) => `P${s.pertemuan_ke}`);
    const lines = [
      ['nim', 'nama_lengkap', ...sesiHeaders, 'hadir', 'terlambat', 'izin_sakit', 'alpha', 'persentase', 'layak_uas'].join(','),
    ];
    for (const st of matrixData.students) {
      const cells = matrixData.sessions.map((s) => st.by_sesi[s.id] ?? '-');
      lines.push(
        [
          st.nim,
          `"${st.nama_lengkap.replace(/"/g, '""')}"`,
          ...cells,
          st.hadir_count,
          st.terlambat_count,
          st.izin_sakit_count,
          st.alpha_count,
          `${st.attendance_percent}%`,
          st.eligible_uas ? 'YA' : 'TIDAK',
        ].join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-kehadiran-kelas-${kelasId.slice(0, 8)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsvTemplate = () => {
    const lines = ['nim,status,late_minutes'];
    for (const r of rosterData?.roster ?? []) {
      const st = r.presensi?.status ?? 'hadir';
      const lm = r.presensi?.lateMinutes ?? 0;
      lines.push(`${r.nim},${st},${lm}`);
    }
    if (lines.length === 1) {
      lines.push('202601001,hadir,0');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template-presensi-sesi-${rosterData?.sesi.pertemuanKe ?? 1}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleUploadCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedSesiId) return;

    onError(null);
    onNotice(null);
    setBulkUploading(true);
    try {
      const text = await file.text();
      const rawLines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      const rows: Array<{ nim: string; status: PresensiStatus; late_minutes: number }> = [];
      for (const line of rawLines) {
        const cols = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, ''));
        if (!cols[0] || cols[0].toLowerCase() === 'nim') continue;
        const rawStatus = (cols[1] || 'hadir').toLowerCase();
        const normalizedStatus: PresensiStatus = (
          PRESENSI_STATUSES as readonly string[]
        ).includes(rawStatus)
          ? (rawStatus as PresensiStatus)
          : 'hadir';
        const lateMin = cols[2] ? Number(cols[2]) || 0 : 0;
        rows.push({ nim: cols[0], status: normalizedStatus, late_minutes: lateMin });
      }

      const parsed = validateWithSchema(BulkImportPresensiSchema, { rows });
      if (!parsed.ok) {
        onError(parsed.message);
        return;
      }

      const res = await lecturerApi.bulkImportPresensi(selectedSesiId, parsed.data);
      const errSuffix =
        res.data.error_count > 0
          ? ` (${res.data.error_count} baris dilewati: ${res.data.errors[0]?.reason ?? ''})`
          : '';
      onNotice(
        `Upload CSV selesai: ${res.data.imported_count}/${res.data.total} presensi tercatat.${errSuffix}`
      );
      await Promise.all([loadRosterAndLive(), onRefreshClass()]);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memproses file CSV presensi');
    } finally {
      setBulkUploading(false);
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

        <LecturerAttendanceLiveCard
          liveJudul={liveJudul}
          onChangeLiveJudul={setLiveJudul}
          liveExternalUrl={liveExternalUrl}
          onChangeLiveExternalUrl={setLiveExternalUrl}
          liveSessions={liveSessions}
          onStartLive={handleStartLive}
          onEndLive={(id) => void handleEndLive(id)}
        />
      </div>

      <LecturerAttendanceRosterCard
        rosterData={rosterData}
        loading={loading}
        bulkUploading={bulkUploading}
        onDownloadCsvTemplate={handleDownloadCsvTemplate}
        onUploadCsv={(e) => void handleUploadCsv(e)}
        onManualStatus={(mhsId, status, reason) => void handleManualStatus(mhsId, status, reason)}
      />

      {matrixData && (
        <LecturerAttendanceMatrixCard
          matrixData={matrixData}
          selectedSesiId={selectedSesiId}
          onDownloadMatrixCsv={handleDownloadClassMatrixCsv}
        />
      )}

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
