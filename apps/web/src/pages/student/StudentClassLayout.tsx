import { ArrowLeft, Bell, CheckCircle2, ShieldAlert, Video } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useOutletContext, useParams } from 'react-router-dom';
import { useElearningShellContext } from '../../components/layouts/ElearningLayout';
import { STUDENT_CLASS_NAV_ITEMS } from '../../config/studentClassNav';
import {
  studentApi,
  type AnnouncementItem,
  type KelasKuliahItem,
  type KrsEnrollmentItem,
  type LiveSessionItem,
  type PresensiSummary,
  type SesiKuliahItem,
  type TugasItem,
} from '../../lib/studentApi';

export interface StudentClassOutletContext {
  kelasId: string;
  kelasInfo: KelasKuliahItem | null;
  sesiList: SesiKuliahItem[];
  presensi: PresensiSummary | null;
  tugasList: TugasItem[];
  liveSessions: LiveSessionItem[];
  handleJoinLive: (sessionId: string) => Promise<{
    mode?: 'livekit' | 'external';
    livekit_url?: string | null;
    room_name?: string;
    token: string | null;
    external_join_url?: string | null;
    is_host?: boolean;
  } | null>;
  refreshClassData: () => Promise<void>;
  setPresensi: (p: PresensiSummary) => void;
  setError: (msg: string | null) => void;
  setNotice: (msg: string | null) => void;
}

export function useStudentClassContext() {
  return useOutletContext<StudentClassOutletContext>();
}

export function StudentClassLayout() {
  const { kelasId } = useParams<{ kelasId: string }>();
  const { pathname } = useLocation();
  const shellCtx = useElearningShellContext();
  const fontScale = shellCtx?.fontScale ?? 'base';

  const [kelasInfo, setKelasInfo] = useState<KelasKuliahItem | null>(null);
  const [myEnrollment, setMyEnrollment] = useState<KrsEnrollmentItem | null>(null);
  const [activatingTuton, setActivatingTuton] = useState(false);
  const [sesiList, setSesiList] = useState<SesiKuliahItem[]>([]);
  const [presensi, setPresensi] = useState<PresensiSummary | null>(null);
  const [tugasList, setTugasList] = useState<TugasItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSessionItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [joinedExternalUrl, setJoinedExternalUrl] = useState<string | null>(null);

  const refreshClassData = useCallback(async () => {
    if (!kelasId) return;
    setLoading(true);
    setError(null);
    try {
      const [krsOpt, annOpt, liveOpt] = await Promise.allSettled([
        studentApi.getMyKrs(),
        studentApi.listAnnouncements(kelasId),
        studentApi.listLiveSessions(kelasId),
      ]);
      let matchedEnrollment: KrsEnrollmentItem | null = null;
      if (krsOpt.status === 'fulfilled') {
        matchedEnrollment = krsOpt.value.data.find((e) => e.kelas.id === kelasId) ?? null;
        setMyEnrollment(matchedEnrollment);
        setKelasInfo(matchedEnrollment?.kelas ?? null);
      }
      if (annOpt.status === 'fulfilled') {
        setAnnouncements(annOpt.value.data);
      }
      if (liveOpt.status === 'fulfilled') {
        setLiveSessions(liveOpt.value.data);
      }

      if (
        matchedEnrollment &&
        matchedEnrollment.status === 'approved' &&
        (matchedEnrollment.ikutTuton === false || !matchedEnrollment.tutonActivatedAt)
      ) {
        return;
      }

      const [sRes, pRes, tRes] = await Promise.all([
        studentApi.listSesiByKelas(kelasId),
        studentApi.getMyPresensi(kelasId),
        studentApi.listTugasByKelas(kelasId),
      ]);
      setSesiList(sRes.data);
      setPresensi(pRes.data);
      setTugasList(tRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat ruang kelas');
    } finally {
      setLoading(false);
    }
  }, [kelasId]);

  useEffect(() => {
    void refreshClassData();
  }, [refreshClassData]);

  useEffect(() => {
    setError(null);
    setNotice(null);
    setJoinedExternalUrl(null);
  }, [pathname]);

  if (!kelasId) return null;

  const activeSlug = pathname.split('/').pop() ?? 'sesi';
  const activeNav =
    STUDENT_CLASS_NAV_ITEMS.find((item) => item.slug === activeSlug) ??
    STUDENT_CLASS_NAV_ITEMS[0];

  const handleActivateTutonInsideClass = async () => {
    if (!myEnrollment) return;
    setActivatingTuton(true);
    setError(null);
    try {
      await studentApi.activateTuton(myEnrollment.id);
      setNotice('Tutorial Online (Tuton) berhasil diaktivasi. Selamat mengikuti perkuliahan!');
      await refreshClassData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktivasi Tuton');
    } finally {
      setActivatingTuton(false);
    }
  };

  const handleJoinLive = async (sessionId: string) => {
    setError(null);
    setJoinedExternalUrl(null);
    try {
      const res = await studentApi.joinLiveSession(sessionId);
      if (res.data.mode === 'external' && res.data.external_join_url) {
        setJoinedExternalUrl(res.data.external_join_url);
        setNotice('Kehadiran otomatis tercatat. Silakan buka ruang meeting eksternal.');
      } else {
        setNotice(
          `Token ruang webinar (${res.data.room_name ?? 'LiveKit'}) siap. Silakan bergabung dengan dosen pengampu.`
        );
      }
      await refreshClassData();
      return res.data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung ke sesi live');
      return null;
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <Link
              to="/elearning"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-zinc-500 hover:text-[#18181B]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Kelasku
            </Link>
            <span className="text-zinc-300">|</span>
            <Link
              to="/dashboard"
              className="font-mono text-xs font-bold uppercase text-[#DC171F] hover:underline"
            >
              Kembali ke Portal Akademik
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-red-50 text-[#DC171F]">
              {kelasInfo
                ? `${kelasInfo.mataKuliah.kodeMk} • ${kelasInfo.mataKuliah.sks} SKS`
                : 'KELAS LMS'}
            </span>
            {kelasInfo && (
              <span className="font-mono text-[11px] text-zinc-500">
                Kelas {kelasInfo.namaKelas} • {kelasInfo.dosen?.user?.namaLengkap ?? 'Dosen STIEPI'}
              </span>
            )}
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            {kelasInfo ? kelasInfo.mataKuliah.namaMk : 'Ruang Kelas LMS'}
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            <strong className="text-[#18181B]">{activeNav.label}:</strong> {activeNav.helper}
          </p>
        </div>

        {presensi && (
          <div className="px-4 py-3 rounded-2xl bg-white border border-zinc-200 min-w-[240px] space-y-1.5 shrink-0">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="text-zinc-600">Kehadiran Berjalan</span>
              <strong className="text-[#DC171F]">
                {presensi.attended_running_count ?? presensi.hadir_count}/
                {presensi.running_sesi_count ?? presensi.total_sesi} (
                {presensi.running_attendance_percent ?? presensi.attendance_percent}%)
              </strong>
            </div>
            <div className="h-2 rounded-full bg-zinc-200 overflow-hidden">
              <div
                className="h-full bg-[#DC171F]"
                style={{
                  width: `${Math.min(
                    100,
                    presensi.running_attendance_percent ?? presensi.attendance_percent
                  )}%`,
                }}
              />
            </div>
            <div className="font-mono text-[10px] text-zinc-500">
              Total semester: {presensi.hadir_count + (presensi.terlambat_count ?? 0) + presensi.izin_sakit_count}/
              {presensi.total_sesi} ({presensi.attendance_percent}%) • Min UAS:{' '}
              {presensi.policy?.min_attendance_percent ?? 75}%
            </div>
          </div>
        )}
        <Link
          to={`/elearning/kelas/${kelasId}/online`}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#DC171F] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-700"
        >
          <Video className="h-4 w-4" />
          Kelas Online
        </Link>
      </div>

      {announcements.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <Bell className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <div className="font-mono font-bold uppercase text-[11px]">
              Pengumuman Terbaru: {announcements[0].judul}
            </div>
            <p>{announcements[0].konten}</p>
          </div>
        </div>
      )}

      {liveSessions.some((ls) => ls.status === 'live') && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-red-900">
            <Video className="w-4 h-4 text-[#DC171F]" />
            <span>
              <strong>Sesi Live Sedang Berlangsung:</strong>{' '}
              {liveSessions.find((ls) => ls.status === 'live')?.judul}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const live = liveSessions.find((ls) => ls.status === 'live');
              if (live) void handleJoinLive(live.id);
            }}
            className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
          >
            Gabung Sesi Live
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex flex-wrap items-center justify-between gap-2">
          <span>{notice}</span>
          {joinedExternalUrl && (
            <a
              href={joinedExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-full bg-emerald-700 text-white font-mono text-[11px] font-bold uppercase hover:bg-emerald-800"
            >
              Buka Meeting Eksternal
            </a>
          )}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs text-zinc-500">
          Memuat ruang kelas...
        </div>
      ) : myEnrollment &&
        myEnrollment.status === 'approved' &&
        (myEnrollment.ikutTuton === false || !myEnrollment.tutonActivatedAt) ? (
        <div className="bg-white border border-amber-300 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-mono text-[11px] font-bold uppercase">
            <ShieldAlert className="w-4 h-4" /> Form Kesediaan Mengikuti Tutorial Online (Tuton)
          </div>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl uppercase text-[#18181B]">
            {myEnrollment.ikutTuton === false
              ? 'Mata Kuliah Ini Diset Tidak Mengikuti Tuton'
              : 'Ruang Tuton Mata Kuliah Ini Belum Diaktivasi'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed max-w-2xl">
            Sesuai prosedur akademik, mahasiswa wajib menyatakan kesediaan mengikuti Tutorial
            Online (Sesi 1–8, Diskusi, Presensi, dan Tugas Tutorial) agar aktivitas belajar tercatat
            ke dalam komponen nilai akhir mata kuliah{' '}
            <strong>{kelasInfo?.mataKuliah.namaMk ?? ''}</strong>.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={activatingTuton}
              onClick={() => void handleActivateTutonInsideClass()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D4ED8] hover:bg-blue-700 text-white font-mono text-xs font-bold uppercase disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {activatingTuton ? 'Memproses Aktivasi...' : 'Saya Setuju & Aktivasi Tuton Sekarang'}
            </button>
            <Link
              to="/dashboard/tuton"
              className="px-4 py-2.5 rounded-full border border-zinc-300 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
            >
              Kelola di Update Tuton
            </Link>
            <Link
              to="/dashboard/krs"
              className="px-4 py-2.5 rounded-full border border-zinc-300 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
            >
              Kembali ke Daftar KRS
            </Link>
          </div>
        </div>
      ) : (
        <div
          className={
            fontScale === 'sm' ? 'text-xs' : fontScale === 'lg' ? 'text-base' : 'text-sm'
          }
        >
          <Outlet
            context={
              {
                kelasId,
                kelasInfo,
                sesiList,
                presensi,
                tugasList,
                liveSessions,
                handleJoinLive,
                refreshClassData,
                setPresensi,
                setError,
                setNotice,
              } satisfies StudentClassOutletContext
            }
          />
        </div>
      )}
    </section>
  );
}
