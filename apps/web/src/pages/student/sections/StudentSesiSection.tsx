import { CheckCircle2, Timer, TrendingUp, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PendahuluanSection } from '../../../components/student/sesi/PendahuluanSection';
import { SessionContentCard } from '../../../components/student/sesi/SessionContentCard';
import { SessionGateBanner } from '../../../components/student/sesi/SessionGateBanner';
import { StudentSesiFooterNav } from '../../../components/student/sesi/StudentSesiFooterNav';
import { StudentPresensiModal } from '../../../components/student/sesi/StudentPresensiModal';
import { computeSessionWindow, formatCountdown, getTabLabel } from '../../../components/student/sesi/sesiWindow';
import { VideoPlayerModal } from '../../../components/student/sesi/VideoPlayerModal';
import { openStudentMaterialItem } from '../../../lib/studentMaterialActions';
import { studentApi, type SesiKuliahItem } from '../../../lib/studentApi';
import { formatDeliveryMode, formatPresensiStatus } from '../../../lib/uiLabels';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentSesiSection() {
  const { kelasId, sesiList, presensi, refreshClassData, setPresensi, setError, setNotice } =
    useStudentClassContext();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const sectionParam = searchParams.get('section');

  const resolveInitialSesiId = (list: SesiKuliahItem[], sec: string | null): string | null => {
    if (list.length === 0) return null;
    if (sec === 'all') return null;
    if (sec !== null) {
      const matched = list.find((s) => String(s.pertemuanKe) === sec);
      if (matched) return matched.id;
    }
    return list[0].id;
  };

  const [activeSesiId, setActiveSesiId] = useState<string | null>(() =>
    resolveInitialSesiId(sesiList, sectionParam)
  );
  const [recordingSesiId, setRecordingSesiId] = useState<string | null>(null);
  const [presensiModalSesi, setPresensiModalSesi] = useState<SesiKuliahItem | null>(null);
  const [acceptingTataTertib, setAcceptingTataTertib] = useState(false);
  const [videoModal, setVideoModal] = useState<{ title: string; fileUrl: string } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (sesiList.length === 0) return;
    if (sectionParam === 'all') {
      if (activeSesiId !== null) setActiveSesiId(null);
      return;
    }
    if (sectionParam !== null) {
      const matched = sesiList.find((s) => String(s.pertemuanKe) === sectionParam);
      if (matched && activeSesiId !== matched.id) {
        setActiveSesiId(matched.id);
        return;
      }
    }
    if (activeSesiId && !sesiList.some((s) => s.id === activeSesiId)) {
      setActiveSesiId(sesiList[0].id);
    } else if (activeSesiId === null && sectionParam !== 'all') {
      setActiveSesiId(sesiList[0].id);
    }
  }, [sesiList, activeSesiId, sectionParam]);

  const handleSelectSesi = (sesi: SesiKuliahItem | null) => {
    setActiveSesiId(sesi ? sesi.id : null);
    const next = new URLSearchParams(searchParams);
    next.set('section', sesi ? String(sesi.pertemuanKe) : 'all');
    setSearchParams(next, { replace: true });
  };

  const presensiBySesi = new Map((presensi?.records ?? []).map((r) => [r.sesiId, r]));
  const recordedSesiSet = new Set(presensiBySesi.keys());
  const pendahuluanSesi = sesiList.find((s) => s.pertemuanKe === 0) ?? null;

  const classProgressPercent = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const s of sesiList) {
      if (s.pertemuanKe >= 1) {
        total += 1;
        if (s.student_progress?.presensi_done || recordedSesiSet.has(s.id)) done += 1;
      }
      total += s.bahanAjars?.length ?? 0;
      done += s.student_progress?.accessed_material_ids.length ?? 0;
      total += s.discussions?.length ?? 0;
      done += s.student_progress?.replied_discussion_ids.length ?? 0;
      total += s.tugasList?.length ?? 0;
      done += s.student_progress?.submitted_tugas_ids.length ?? 0;
    }
    return total === 0 ? 0 : Math.min(100, Math.round((done / total) * 100));
  }, [sesiList, recordedSesiSet]);

  const getSessionWindow = (s: SesiKuliahItem) =>
    computeSessionWindow(s, nowMs, presensi?.policy?.attendance_open_before_min ?? 15, presensi?.policy?.attendance_tolerance_min ?? 15);

  const handlePresensi = async (payload: {
    sesiId: string;
    pin?: string;
    latitude?: number;
    longitude?: number;
    location_accuracy_m?: number;
    selfie_url?: string;
  }) => {
    setRecordingSesiId(payload.sesiId);
    setError(null);
    setNotice(null);
    try {
      await studentApi.recordPresensi(kelasId, payload.sesiId, payload.pin, {
        latitude: payload.latitude,
        longitude: payload.longitude,
        location_accuracy_m: payload.location_accuracy_m,
        selfie_url: payload.selfie_url,
      });
      setNotice('Presensi kehadiran berhasil dicatat beserta bukti lokasi & foto.');
      setPresensiModalSesi(null);
      const pRes = await studentApi.getMyPresensi(kelasId);
      setPresensi(pRes.data);
      await refreshClassData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat presensi');
      throw err;
    } finally {
      setRecordingSesiId(null);
    }
  };

  const handleOpenMaterial = async (bahanId: string, fileUrl: string, judul: string) => {
    setError(null);
    try {
      await openStudentMaterialItem({
        bahanId,
        fileUrl,
        judul,
        onOpenVideo: setVideoModal,
        onRefresh: refreshClassData,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuka materi');
    }
  };

  const handleAcceptTataTertib = async (enrollmentId: string) => {
    setAcceptingTataTertib(true);
    setError(null);
    setNotice(null);
    try {
      await studentApi.acceptTataTertib(enrollmentId);
      setNotice('Tata Tertib Tuton berhasil disetujui. Silakan lanjut mengikuti Sesi 1–8.');
      await refreshClassData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan persetujuan Tata Tertib');
    } finally {
      setAcceptingTataTertib(false);
    }
  };

  return (
    <div className="space-y-4">
      {sesiList.length > 0 && (
        <>
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="inline-flex items-center gap-1.5 font-bold uppercase text-zinc-600">
                <TrendingUp className="w-3.5 h-3.5 text-[#DC171F]" />
                Progress Penyelesaian Kelas Tuton
              </span>
              <strong className="text-[#DC171F]">{classProgressPercent}%</strong>
            </div>
            <div className="h-2.5 rounded-full bg-zinc-200 overflow-hidden">
              <div
                className="h-full bg-[#DC171F] transition-all duration-300"
                style={{ width: `${classProgressPercent}%` }}
              />
            </div>
          </div>

          <div data-tour="sesi-tabs" className="flex flex-wrap items-center gap-2 bg-white border border-zinc-200 rounded-2xl p-3">
            {sesiList.map((s) => {
              const sp = s.student_progress;
              const isPresensiDone = Boolean(sp?.presensi_done || recordedSesiSet.has(s.id));
              const materialsDone =
                (s.bahanAjars?.length ?? 0) === 0 ||
                (sp?.accessed_material_ids.length ?? 0) >= (s.bahanAjars?.length ?? 0);
              const forumsDone =
                (s.discussions?.length ?? 0) === 0 ||
                (sp?.replied_discussion_ids.length ?? 0) >= (s.discussions?.length ?? 0);
              const tugasDone =
                (s.tugasList?.length ?? 0) === 0 ||
                (sp?.submitted_tugas_ids.length ?? 0) >= (s.tugasList?.length ?? 0);
              const done =
                s.pertemuanKe === 0
                  ? Boolean(sp?.tata_tertib_accepted) && materialsDone
                  : isPresensiDone && materialsDone && forumsDone && tugasDone;
              const selected = activeSesiId === s.id;

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSesi(s)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#DC171F] text-white'
                      : done
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {done && <CheckCircle2 className="w-3 h-3" />}
                  <span>{getTabLabel(s.pertemuanKe)}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelectSesi(null)}
              className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                activeSesiId === null
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Semua ({sesiList.length})
            </button>
          </div>
        </>
      )}

      {sesiList.length === 0 ? (
        <p className="text-sm text-zinc-500">Belum ada sesi kuliah dijadwalkan.</p>
      ) : (
        sesiList
          .filter((s) => activeSesiId === null || s.id === activeSesiId)
          .map((s) => {
            const rec = presensiBySesi.get(s.id);
            const win = getSessionWindow(s);
            const sp = s.student_progress;
            const accessedSet = new Set(sp?.accessed_material_ids ?? []);
            const repliedSet = new Set(sp?.replied_discussion_ids ?? []);
            const submittedSet = new Set(sp?.submitted_tugas_ids ?? []);
            const attemptedExamSet = new Set(sp?.attempted_exam_ids ?? []);

            return (
              <div
                key={s.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-zinc-100">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F5F0]">
                        {s.pertemuanKe === 0 ? 'Pendahuluan (Sesi 0)' : `Pertemuan ${s.pertemuanKe}`}
                      </span>
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-50 text-[#DC171F]">
                        {formatDeliveryMode(s.deliveryMode)}
                      </span>
                      {s.isRescheduled && (
                        <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          Jadwal Pengganti
                        </span>
                      )}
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
                    <h3 className="font-display font-bold text-base sm:text-lg">{s.judul}</h3>
                    {s.deskripsi && (
                      <div className="rounded-xl bg-[#F7F5F0] border border-zinc-200 px-3 py-2 text-xs text-zinc-700 leading-relaxed">
                        {s.deskripsi}
                      </div>
                    )}
                    {s.isRescheduled && s.rescheduleReason && (
                      <p className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-900">
                        <strong>Pindah Jadwal:</strong> {s.rescheduleReason}
                      </p>
                    )}
                  </div>

                  <div data-tour="sesi-attendance" className="shrink-0">
                    {s.pertemuanKe === 0 ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px] font-bold uppercase">
                        Orientasi (Tidak Dihitung Absen UAS)
                      </span>
                    ) : rec ? (
                      rec.status === 'alpha' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-100 text-red-700 font-mono text-xs font-bold uppercase">
                            <XCircle className="w-4 h-4" /> Tidak Hadir (Alpha)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/elearning/kelas/${kelasId}/izin?targetType=sesi&targetId=${s.id}`)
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
                            ? `Telat ${rec.lateMinutes ?? 0} menit`
                            : `${formatPresensiStatus(rec.status)} (${new Date(rec.recordedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})`}
                        </span>
                      )
                    ) : win.state === 'not_open' ? (
                      <button
                        type="button"
                        disabled
                        className="px-4 py-2 rounded-full bg-zinc-200 text-zinc-500 font-mono text-xs font-bold uppercase cursor-not-allowed"
                      >
                        {s.attendanceGateMode === 'lecturer_manual'
                          ? 'Menunggu Dosen Membuka'
                          : 'Belum Dibuka'}
                      </button>
                    ) : win.state === 'closed' ? (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/elearning/kelas/${kelasId}/izin?targetType=sesi&targetId=${s.id}`)
                        }
                        className="px-4 py-2 rounded-full border border-red-300 bg-red-50 text-red-700 font-mono text-xs font-bold uppercase hover:bg-red-100 cursor-pointer"
                      >
                        Ajukan Izin
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={recordingSesiId === s.id}
                        onClick={() => setPresensiModalSesi(s)}
                        className={`px-4 py-2 rounded-full text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50 ${
                          win.state === 'open_late'
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-[#18181B] hover:bg-zinc-800'
                        }`}
                      >
                        {recordingSesiId === s.id
                          ? 'Mencatat...'
                          : win.state === 'open_late'
                            ? 'Catat Presensi (Telat)'
                            : '1. Catat Kehadiran'}
                      </button>
                    )}
                  </div>
                </div>

                {s.pertemuanKe >= 1 && (
                  <div className="text-xs text-zinc-600 flex flex-wrap items-center gap-3">
                    <span>
                      {win.opensAt ? `Buka: ${win.opensAt.toLocaleString('id-ID')}` : 'Presensi terbuka fleksibel'}
                      {win.lateAfterAt
                        ? ` • Batas Tepat Waktu: ${win.lateAfterAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
                        : ''}
                      {win.closesAt ? ` • Tenggat Tutup: ${win.closesAt.toLocaleString('id-ID')}` : ''}
                    </span>
                    {!rec && win.state === 'not_open' && win.opensAt && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-zinc-600">
                        <Timer className="w-3.5 h-3.5" /> Dibuka dalam{' '}
                        {formatCountdown(win.opensAt.getTime() - nowMs)}
                      </span>
                    )}
                  </div>
                )}

                {s.pertemuanKe === 0 ? (
                  <PendahuluanSection
                    sesi={s}
                    accessedSet={accessedSet}
                    acceptingTataTertib={acceptingTataTertib}
                    onAcceptTataTertib={() =>
                      sp?.enrollment_id
                        ? handleAcceptTataTertib(sp.enrollment_id)
                        : Promise.resolve()
                    }
                    onOpenMaterial={handleOpenMaterial}
                  />
                ) : pendahuluanSesi && pendahuluanSesi.student_progress?.tata_tertib_accepted === false ? (
                  <SessionGateBanner
                    reason="Setujui Tata Tertib pada Sesi 0 (Pendahuluan) terlebih dahulu untuk membuka materi, diskusi, dan presensi sesi ini."
                    onGoToPendahuluan={() => handleSelectSesi(pendahuluanSesi)}
                  />
                ) : (
                  <>
                    <SessionGateBanner
                      reason={sp?.gate_status?.reason ?? null}
                      onGoToPendahuluan={pendahuluanSesi ? () => handleSelectSesi(pendahuluanSesi) : undefined}
                    />
                    <SessionContentCard
                      kelasId={kelasId}
                      sesi={s}
                      accessedSet={accessedSet}
                      repliedSet={repliedSet}
                      submittedSet={submittedSet}
                      attemptedExamSet={attemptedExamSet}
                      onOpenMaterial={handleOpenMaterial}
                      onOpenForum={(discussionId) => navigate(`/elearning/kelas/${kelasId}/diskusi?discussionId=${encodeURIComponent(discussionId)}`)}
                      onOpenTugas={() => navigate(`/elearning/kelas/${kelasId}/tugas`)}
                      onOpenUjian={() => navigate(`/elearning/kelas/${kelasId}/ujian`)}
                      onRefreshClassData={refreshClassData}
                      onError={setError}
                      onNotice={setNotice}
                    />
                  </>
                )}
              </div>
            );
          })
      )}

      {activeSesiId && (
        <StudentSesiFooterNav
          sesiList={sesiList}
          activeSesiId={activeSesiId}
          onSelectSesi={handleSelectSesi}
        />
      )}

      {videoModal && (
        <VideoPlayerModal
          title={videoModal.title}
          fileUrl={videoModal.fileUrl}
          onClose={() => setVideoModal(null)}
        />
      )}

      <StudentPresensiModal open={Boolean(presensiModalSesi)} sesi={presensiModalSesi} requireSelfie={Boolean(presensi?.policy?.require_attendance_selfie)} requireLocation={Boolean(presensi?.policy?.require_attendance_location)} initialPin="" submitting={Boolean(presensiModalSesi && recordingSesiId === presensiModalSesi.id)} onClose={() => setPresensiModalSesi(null)} onSubmit={handlePresensi} />
    </div>
  );
}
