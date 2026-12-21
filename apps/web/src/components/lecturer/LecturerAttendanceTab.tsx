import {
  BulkImportPresensiSchema,
  CreateLiveSessionSchema,
  PRESENSI_STATUSES,
  type PresensiStatus,
} from '@mystiepi/shared';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  lecturerApi,
  type KelasAttendanceMatrixResult,
  type SesiAttendanceRosterResult,
} from '../../lib/lecturerApi';
import type { LiveSessionItem, SesiKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { LecturerAttendanceControlCard } from './LecturerAttendanceControlCard';
import { LecturerAttendanceLiveCard } from './LecturerAttendanceLiveCard';
import { LecturerAttendanceMatrixCard } from './LecturerAttendanceMatrixCard';
import { LecturerAttendanceRosterCard } from './LecturerAttendanceRosterCard';
import { LecturerBapFormCard } from './LecturerBapFormCard';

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
  const [subTab, setSubTab] = useState<'presensi' | 'live' | 'bap'>('presensi');
  const [busyAction, setBusyAction] = useState<string | null>(null);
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
    setBusyAction('close');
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
    } finally {
      setBusyAction(null);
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
    setBusyAction('bap');
    try {
      await lecturerApi.saveSesiBap(selectedSesiId, { bap_summary: bapSummary });
      onNotice('Berita Acara Perkuliahan (BAP) & bukti mengajar tersimpan.');
      await loadRosterAndLive();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan BAP');
    } finally {
      setBusyAction(null);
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
        Buat minimal satu sesi kuliah di tab <strong>Pertemuan &amp; Materi</strong> terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'presensi', label: '1. Presensi & Daftar Hadir' },
              { id: 'live', label: `2. Kelas Tatap Muka Maya (${liveSessions.length})` },
              { id: 'bap', label: '3. Rekap Matriks & BAP' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                subTab === t.id
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <select
          aria-label="Pilih Pertemuan Presensi"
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

      {subTab === 'presensi' && (
        <div className="space-y-5">
          <LecturerAttendanceControlCard
            rosterSesi={rosterData?.sesi}
            pinInput={pinInput}
            onChangePinInput={setPinInput}
            markAlphaOnClose={markAlphaOnClose}
            onChangeMarkAlphaOnClose={setMarkAlphaOnClose}
            busyAction={busyAction}
            onOpenNow={() => void handleOpenNow()}
            onCloseNow={() => void handleCloseNow()}
          />

          <LecturerAttendanceRosterCard
            rosterData={rosterData}
            loading={loading}
            bulkUploading={bulkUploading}
            onDownloadCsvTemplate={handleDownloadCsvTemplate}
            onUploadCsv={(e) => void handleUploadCsv(e)}
            onManualStatus={(mhsId, status, reason) => void handleManualStatus(mhsId, status, reason)}
          />
        </div>
      )}

      {subTab === 'live' && (
        <LecturerAttendanceLiveCard
          liveJudul={liveJudul}
          onChangeLiveJudul={setLiveJudul}
          liveExternalUrl={liveExternalUrl}
          onChangeLiveExternalUrl={setLiveExternalUrl}
          liveSessions={liveSessions}
          onStartLive={handleStartLive}
          onEndLive={(id) => void handleEndLive(id)}
        />
      )}

      {subTab === 'bap' && (
        <div className="space-y-5">
          {matrixData && (
            <LecturerAttendanceMatrixCard
              matrixData={matrixData}
              selectedSesiId={selectedSesiId}
              onDownloadMatrixCsv={handleDownloadClassMatrixCsv}
            />
          )}

          <LecturerBapFormCard
            bapSummary={bapSummary}
            onChangeBapSummary={setBapSummary}
            bapRecordedAt={rosterData?.sesi.bapRecordedAt}
            saving={busyAction === 'bap'}
            onSubmit={handleSaveBap}
          />
        </div>
      )}
    </div>
  );
}
