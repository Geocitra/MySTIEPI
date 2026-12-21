import { CreateLiveSessionSchema, type PresensiStatus } from '@mystiepi/shared';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { lecturerApi, type SesiAttendanceRosterResult } from '../../lib/lecturerApi';
import type { LiveSessionItem, SesiKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { LecturerAttendanceControlCard } from './LecturerAttendanceControlCard';
import { LecturerAttendanceLiveCard } from './LecturerAttendanceLiveCard';
import { LecturerAttendanceRosterCard } from './LecturerAttendanceRosterCard';
import { LecturerBapFormCard } from './LecturerBapFormCard';

interface SessionAttendanceLiveBapBlockProps {
  kelasId: string;
  sesi: SesiKuliahItem;
  onRefreshClass: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function SessionAttendanceLiveBapBlock({
  kelasId,
  sesi,
  onRefreshClass,
  onError,
  onNotice,
}: SessionAttendanceLiveBapBlockProps) {
  const [rosterData, setRosterData] = useState<SesiAttendanceRosterResult | null>(null);
  const [liveSessions, setLiveSessions] = useState<LiveSessionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [markAlphaOnClose, setMarkAlphaOnClose] = useState(true);
  const [bapSummary, setBapSummary] = useState('');
  const [liveJudul, setLiveJudul] = useState('');
  const [liveExternalUrl, setLiveExternalUrl] = useState('');
  const [bulkUploading, setBulkUploading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const loadSesiData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, lRes] = await Promise.all([
        lecturerApi.getSesiPresensiRoster(sesi.id),
        lecturerApi.listLiveSessions(kelasId),
      ]);
      setRosterData(rRes.data?.sesi ? rRes.data : null);
      setBapSummary(rRes.data?.sesi?.bapSummary ?? '');
      setPinInput(rRes.data?.sesi?.attendancePin ?? '');
      setLiveSessions(
        Array.isArray(lRes.data)
          ? lRes.data.filter((l) => !l.sesiId || l.sesiId === sesi.id)
          : []
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat presensi & kelas live sesi');
    } finally {
      setLoading(false);
    }
  }, [kelasId, sesi.id, onError]);

  useEffect(() => {
    void loadSesiData();
  }, [loadSesiData]);

  const handleOpenNow = async () => {
    onError(null);
    onNotice(null);
    setBusyAction('open');
    try {
      await lecturerApi.controlSesiAttendance(sesi.id, {
        action: 'open_now',
        ...(pinInput.trim() ? { pin: pinInput.trim() } : {}),
        mark_alpha: false,
      });
      onNotice('Presensi sesi dibuka sekarang.');
      await Promise.all([loadSesiData(), onRefreshClass()]);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuka presensi sesi');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCloseNow = async () => {
    onError(null);
    onNotice(null);
    setBusyAction('close');
    try {
      const res = await lecturerApi.controlSesiAttendance(sesi.id, {
        action: 'close_now',
        mark_alpha: markAlphaOnClose,
      });
      onNotice(
        markAlphaOnClose
          ? `Presensi sesi ditutup. ${res.data.marked_alpha_count} mahasiswa yang belum absen ditandai Alpa.`
          : 'Presensi sesi berhasil ditutup.'
      );
      await Promise.all([loadSesiData(), onRefreshClass()]);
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
    onError(null);
    try {
      await lecturerApi.recordPresensiManual(kelasId, {
        sesi_id: sesi.id,
        mahasiswa_id: mahasiswaId,
        status,
        ...(overrideReason ? { override_reason: overrideReason } : {}),
      });
      onNotice(`Status kehadiran diperbarui menjadi ${status.toUpperCase()}.`);
      await loadSesiData();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengubah status presensi');
    }
  };

  const handleSaveBap = async (e: FormEvent) => {
    e.preventDefault();
    onError(null);
    onNotice(null);
    setBusyAction('bap');
    try {
      await lecturerApi.saveSesiBap(sesi.id, { bap_summary: bapSummary });
      onNotice('Berita Acara Perkuliahan (BAP) sesi berhasil disimpan.');
      await loadSesiData();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan BAP');
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartLive = async (e: FormEvent) => {
    e.preventDefault();
    if (!liveJudul.trim()) return;
    const parsed = validateWithSchema(CreateLiveSessionSchema, {
      sesi_id: sesi.id,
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
      onNotice('Sesi Zoom / Live Con-Call dibuat & otomatis mencatat kehadiran mahasiswa.');
      await loadSesiData();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memulai sesi Live');
    }
  };

  const handleEndLive = async (sessionId: string) => {
    onError(null);
    try {
      await lecturerApi.endLiveSession(sessionId);
      onNotice('Sesi Live Con-Call diakhiri.');
      await loadSesiData();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengakhiri sesi Live');
    }
  };

  const handleDownloadCsvTemplate = () => {
    if (!rosterData) return;
    const header = ['nim', 'nama_lengkap', 'status', 'catatan'];
    const rows = rosterData.roster.map((r) => [
      r.nim,
      `"${r.nama_lengkap.replace(/"/g, '""')}"`,
      r.presensi?.status ?? 'hadir',
      `"${(r.presensi?.overrideReason ?? '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template-presensi-pertemuan-${sesi.pertemuanKe}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBulkUploading(true);
    onError(null);
    onNotice(null);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const rows = lines
        .slice(1)
        .map((line) => {
          const cols = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, ''));
          const nim = cols[0] ?? '';
          const status = (cols[1] || 'hadir').toLowerCase() as PresensiStatus;
          return { nim, status, late_minutes: Number(cols[2] ?? 0) || 0 };
        })
        .filter((r) => r.nim.length >= 4);
      const res = await lecturerApi.bulkImportPresensi(sesi.id, { rows });
      onNotice(
        `Upload CSV selesai: ${res.data.imported_count} diperbarui${
          res.data.error_count > 0 ? `, ${res.data.error_count} baris gagal.` : '.'
        }`
      );
      await loadSesiData();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengunggah CSV presensi');
    } finally {
      setBulkUploading(false);
    }
  };

  return (
    <div className="space-y-4">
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

      <LecturerAttendanceLiveCard
        liveJudul={liveJudul}
        onChangeLiveJudul={setLiveJudul}
        liveExternalUrl={liveExternalUrl}
        onChangeLiveExternalUrl={setLiveExternalUrl}
        liveSessions={liveSessions}
        onStartLive={handleStartLive}
        onEndLive={(id) => void handleEndLive(id)}
      />

      <LecturerAttendanceRosterCard
        rosterData={rosterData}
        loading={loading}
        bulkUploading={bulkUploading}
        onDownloadCsvTemplate={handleDownloadCsvTemplate}
        onUploadCsv={(e) => void handleUploadCsv(e)}
        onManualStatus={(mhsId, status, reason) => void handleManualStatus(mhsId, status, reason)}
      />

      <LecturerBapFormCard
        bapSummary={bapSummary}
        onChangeBapSummary={setBapSummary}
        bapRecordedAt={rosterData?.sesi?.bapRecordedAt}
        saving={busyAction === 'bap'}
        onSubmit={handleSaveBap}
      />
    </div>
  );
}
