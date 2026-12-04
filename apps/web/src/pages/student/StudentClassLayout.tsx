import { ArrowLeft, Bell, BookOpen, HelpCircle, Video, Wifi } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useOutletContext, useParams } from 'react-router-dom';
import { STUDENT_CLASS_NAV_ITEMS } from '../../config/studentClassNav';
import {
  studentApi,
  type AnnouncementItem,
  type KelasKuliahItem,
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

  const [kelasInfo, setKelasInfo] = useState<KelasKuliahItem | null>(null);
  const [sesiList, setSesiList] = useState<SesiKuliahItem[]>([]);
  const [presensi, setPresensi] = useState<PresensiSummary | null>(null);
  const [tugasList, setTugasList] = useState<TugasItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSessionItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState<'sm' | 'base' | 'lg'>('base');

  const refreshClassData = useCallback(async () => {
    if (!kelasId) return;
    setLoading(true);
    setError(null);
    try {
      const [sRes, pRes, tRes] = await Promise.all([
        studentApi.listSesiByKelas(kelasId),
        studentApi.getMyPresensi(kelasId),
        studentApi.listTugasByKelas(kelasId),
      ]);
      setSesiList(sRes.data);
      setPresensi(pRes.data);
      setTugasList(tRes.data);

      const [krsOpt, annOpt, liveOpt] = await Promise.allSettled([
        studentApi.getMyKrs(),
        studentApi.listAnnouncements(kelasId),
        studentApi.listLiveSessions(kelasId),
      ]);
      if (krsOpt.status === 'fulfilled') {
        const matched = krsOpt.value.data.find((e) => e.kelas.id === kelasId);
        setKelasInfo(matched?.kelas ?? null);
      }
      if (annOpt.status === 'fulfilled') {
        setAnnouncements(annOpt.value.data);
      }
      if (liveOpt.status === 'fulfilled') {
        setLiveSessions(liveOpt.value.data);
      }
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
  }, [pathname]);

  if (!kelasId) return null;

  const activeSlug = pathname.split('/').pop() ?? 'sesi';
  const activeNav =
    STUDENT_CLASS_NAV_ITEMS.find((item) => item.slug === activeSlug) ??
    STUDENT_CLASS_NAV_ITEMS[0];

  const handleJoinLive = async (sessionId: string) => {
    setError(null);
    try {
      const res = await studentApi.joinLiveSession(sessionId);
      setNotice(
        `Token ruang webinar (${res.data.room_name ?? 'LiveKit'}) siap. Silakan bergabung dengan dosen pengampu.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung ke sesi live');
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* LMS Utility Bar (ala ElearningUT) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#F7F5F0] border border-zinc-200 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-700">
            <Wifi className="w-3.5 h-3.5" /> Sinyal: Terhubung
          </span>
          <Link
            to="/unduh"
            className="inline-flex items-center gap-1 text-zinc-700 hover:text-[#1D4ED8] font-medium"
          >
            <BookOpen className="w-3.5 h-3.5" /> Perpustakaan Digital
          </Link>
          <Link
            to="/ppid"
            className="inline-flex items-center gap-1 text-zinc-700 hover:text-[#1D4ED8] font-medium"
          >
            <HelpCircle className="w-3.5 h-3.5" /> Panduan &amp; Bantuan
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase text-zinc-500 mr-1">Ukuran Teks:</span>
          {(
            [
              { key: 'sm', label: 'A-' },
              { key: 'base', label: 'A' },
              { key: 'lg', label: 'A+' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFontScale(opt.key)}
              className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                fontScale === opt.key
                  ? 'bg-[#18181B] text-white'
                  : 'bg-white border border-zinc-300 text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <Link
            to="/dashboard/krs"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-zinc-500 hover:text-[#18181B] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar KRS
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8]">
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
          <div className="px-4 py-3 rounded-2xl bg-white border border-zinc-200 min-w-[220px] space-y-1.5 shrink-0">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="text-zinc-600">Kehadiran Sesi</span>
              <strong className="text-[#1D4ED8]">
                {presensi.hadir_count}/{presensi.total_sesi} ({presensi.attendance_percent}%)
              </strong>
            </div>
            <div className="h-2 rounded-full bg-zinc-200 overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8]"
                style={{ width: `${Math.min(100, presensi.attendance_percent)}%` }}
              />
            </div>
            <div className="font-mono text-[10px] text-zinc-500">
              Syarat minimal UAS: {presensi.policy?.min_attendance_percent ?? 75}%
            </div>
          </div>
        )}
        <Link
          to={`/dashboard/kelas/${kelasId}/online`}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#1D4ED8] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-blue-700"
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
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-blue-900">
            <Video className="w-4 h-4 text-[#1D4ED8]" />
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
            className="px-4 py-2 rounded-full bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase hover:bg-blue-700 cursor-pointer"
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
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs text-zinc-500">
          Memuat ruang kelas...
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
