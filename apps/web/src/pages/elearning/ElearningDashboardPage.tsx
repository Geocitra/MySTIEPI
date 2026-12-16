import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { hasAnyRole, ROLE_GROUPS } from '@mystiepi/shared';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { lecturerApi } from '../../lib/lecturerApi';
import {
  studentApi,
  type AnnouncementItem,
  type KelasKuliahItem,
  type KrsEnrollmentItem,
  type StudentOverviewResponse,
} from '../../lib/studentApi';

type CourseFilter = 'ALL' | 'TUTON_ACTIVE' | 'TUTON_PENDING';

export function ElearningDashboardPage() {
  const { user } = useAuth();
  const isLecturer = hasAnyRole(user?.primary_role, ROLE_GROUPS.ELEARNING_STAFF);

  const [enrollments, setEnrollments] = useState<KrsEnrollmentItem[]>([]);
  const [optedOutCount, setOptedOutCount] = useState(0);
  const [lecturerClasses, setLecturerClasses] = useState<KelasKuliahItem[]>([]);
  const [overview, setOverview] = useState<StudentOverviewResponse | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<CourseFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError(null);

    if (isLecturer) {
      Promise.allSettled([lecturerApi.listKelas(), studentApi.listAnnouncements()])
        .then(([kelasRes, annRes]) => {
          if (!active) return;
          if (kelasRes.status === 'fulfilled') {
            const nidn = user.dosenProfile?.nidn;
            const list =
              user.primary_role === 'dosen' && nidn
                ? kelasRes.value.data.filter((k) => k.dosen.nidn === nidn)
                : kelasRes.value.data;
            setLecturerClasses(list);
          }
          if (annRes.status === 'fulfilled') setAnnouncements(annRes.value.data);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      Promise.allSettled([
        studentApi.getMyKrs(),
        studentApi.getStudentOverview(),
        studentApi.listAnnouncements(),
      ])
        .then(([krsRes, ovRes, annRes]) => {
          if (!active) return;
          if (krsRes.status === 'fulfilled') {
            const approved = krsRes.value.data.filter((item) => item.status === 'approved');
            setEnrollments(approved.filter((item) => item.ikutTuton !== false));
            setOptedOutCount(approved.filter((item) => item.ikutTuton === false).length);
          } else {
            setError('Gagal memuat daftar kelas aktif Anda.');
          }
          if (ovRes.status === 'fulfilled') setOverview(ovRes.value.data);
          if (annRes.status === 'fulfilled') setAnnouncements(annRes.value.data);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [user, isLecturer]);

  const classMetricsMap = useMemo(() => {
    const map = new Map<string, { attended: number; total: number; pendingTasks: number }>();
    if (!overview) return map;

    for (const s of overview.upcoming_sessions) {
      const entry = map.get(s.kelas_id) ?? { attended: 0, total: 0, pendingTasks: 0 };
      entry.total += 1;
      if (s.attended) entry.attended += 1;
      map.set(s.kelas_id, entry);
    }
    for (const t of overview.upcoming_tasks) {
      const entry = map.get(t.kelas_id) ?? { attended: 0, total: 0, pendingTasks: 0 };
      entry.pendingTasks += 1;
      map.set(t.kelas_id, entry);
    }
    return map;
  }, [overview]);

  const filteredStudentCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrollments.filter((item) => {
      if (filter === 'TUTON_ACTIVE' && !item.tutonActivatedAt) return false;
      if (filter === 'TUTON_PENDING' && item.tutonActivatedAt) return false;
      if (!q) return true;
      return (
        item.kelas.mataKuliah.kodeMk.toLowerCase().includes(q) ||
        item.kelas.mataKuliah.namaMk.toLowerCase().includes(q) ||
        item.kelas.namaKelas.toLowerCase().includes(q)
      );
    });
  }, [enrollments, filter, searchQuery]);

  const filteredLecturerCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lecturerClasses.filter((k) => {
      if (!q) return true;
      return (
        k.mataKuliah.kodeMk.toLowerCase().includes(q) ||
        k.mataKuliah.namaMk.toLowerCase().includes(q) ||
        k.namaKelas.toLowerCase().includes(q)
      );
    });
  }, [lecturerClasses, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#18181B] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#CCFF00]">
            <BookOpen className="w-3.5 h-3.5" /> Dasbor E-Learning &amp; Tutorial Online
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
            Ikhtisar Kelas ({isLecturer ? lecturerClasses.length : enrollments.length})
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Ruang belajar terfokus untuk akses Sesi 1–8, presensi kehadiran, forum diskusi, tugas,
            live Tuweb, dan rekap progres nilai kelas. Untuk administrasi KRS, Billing, KTPU, atau
            LKAM silakan kembali ke Portal MySTIEPI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#18181B] px-4 py-2.5 font-mono text-xs font-bold uppercase hover:bg-zinc-200 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Portal MySTIEPI
          </Link>
          <Link
            to="/perpustakaan"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-600 bg-zinc-900 text-white px-4 py-2.5 font-mono text-xs font-bold uppercase hover:bg-zinc-800 transition-colors"
          >
            Perpustakaan Digital
          </Link>
        </div>
      </div>

      {/* Pengumuman Pelaksanaan Tuton */}
      {announcements.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <Megaphone className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <div className="font-mono font-bold uppercase text-amber-900">
              {announcements[0].judul}
            </div>
            <p className="text-amber-800 line-clamp-2">{announcements[0].konten}</p>
          </div>
        </div>
      )}

      {/* Search & Status Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode mata kuliah atau nama kelas..."
            aria-label="Cari kelas e-learning"
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-zinc-300 text-xs focus:outline-none focus:border-[#18181B]"
          />
        </div>

        {!isLecturer && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['ALL', 'Semua Kelas'],
                ['TUTON_ACTIVE', 'Tuton Aktif'],
                ['TUTON_PENDING', 'Perlu Aktivasi'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`px-3.5 py-2 rounded-full font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                  filter === value
                    ? 'bg-[#18181B] text-white'
                    : 'bg-white border border-zinc-300 text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!isLecturer && optedOutCount > 0 && (
        <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-700">
          <span>
            Terdapat <strong>{optedOutCount}</strong> mata kuliah KRS disetujui dengan status{' '}
            <strong>Tidak Mengikuti Tuton</strong> di pengisian Update Tuton.
          </span>
          <Link
            to="/dashboard/tuton"
            className="font-mono text-[11px] font-bold uppercase text-[#DC171F] hover:underline"
          >
            Kelola Update Tuton →
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center font-mono text-xs text-zinc-500">
          Memuat daftar kelas E-Learning STIEPI...
        </div>
      ) : isLecturer ? (
        filteredLecturerCourses.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-xs text-zinc-500">
            Belum ada kelas pengajaran yang cocok dengan filter pencarian.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLecturerCourses.map((k) => (
              <article
                key={k.id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-900 text-white">
                      {k.mataKuliah.kodeMk} • {k.mataKuliah.sks} SKS
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {k._count?.enrollments ?? 0} Mahasiswa
                    </span>
                  </div>
                  <h2 className="font-display font-extrabold text-base text-[#18181B]">
                    {k.mataKuliah.namaMk}
                  </h2>
                  <p className="font-mono text-[11px] text-zinc-500">
                    Kelas {k.namaKelas} • {k.metodePembelajaran ?? 'Tuweb / Tuton'}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                  <Link
                    to={`/elearning/dosen/kelas/${k.id}/materi`}
                    className="flex-1 inline-flex items-center justify-center rounded-full bg-[#DC171F] px-4 py-2 font-mono text-[11px] font-bold uppercase text-white hover:bg-red-700"
                  >
                    Kelola Kelas →
                  </Link>
                  <a
                    href={`/elearning/dosen/kelas/${k.id}/materi`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Buka di tab baru"
                    className="p-2 rounded-full border border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )
      ) : filteredStudentCourses.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center space-y-3">
          <p className="text-sm text-zinc-600">
            Belum ada kelas KRS disetujui (approved) yang cocok dengan filter ini.
          </p>
          <Link
            to="/dashboard/krs"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-5 py-2.5 font-mono text-xs font-bold uppercase text-white"
          >
            Kelola KRS di MySTIEPI →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudentCourses.map((item) => {
            const metrics = classMetricsMap.get(item.kelas.id);
            const progressPct =
              metrics && metrics.total > 0
                ? Math.round((metrics.attended / metrics.total) * 100)
                : 0;
            const tutonActive = Boolean(item.tutonActivatedAt);

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#18181B] text-white">
                      {item.kelas.mataKuliah.kodeMk} • {item.kelas.mataKuliah.sks} SKS
                    </span>
                    {tutonActive ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3" /> Tuton Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        <ShieldAlert className="w-3 h-3" /> Perlu Aktivasi
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-display font-extrabold text-base text-[#18181B] leading-snug">
                      {item.kelas.mataKuliah.namaMk}
                    </h2>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Kelas {item.kelas.namaKelas} • Tutor: {item.kelas.dosen.user.namaLengkap}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500">
                      <span>Progres Sesi Hadir</span>
                      <span className="font-bold text-[#18181B]">{progressPct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#DC171F] transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        {item.kelas.hari
                          ? `${item.kelas.hari} ${item.kelas.jamMulai ?? ''}`
                          : item.kelas.metodePembelajaran ?? 'Tuton Asinkron'}
                      </span>
                      {metrics && metrics.pendingTasks > 0 && (
                        <span className="font-bold text-amber-700">
                          {metrics.pendingTasks} tugas aktif
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-zinc-100">
                  <Link
                    to={`/elearning/kelas/${item.kelas.id}/sesi`}
                    className="flex-1 inline-flex items-center justify-center rounded-full bg-[#DC171F] px-4 py-2 font-mono text-[11px] font-bold uppercase text-white hover:bg-red-700 transition-colors"
                  >
                    Masuk Ruang Tuton →
                  </Link>
                  <a
                    href={`/elearning/kelas/${item.kelas.id}/sesi`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Buka kelas di tab baru"
                    aria-label={`Buka ${item.kelas.mataKuliah.namaMk} di tab baru`}
                    className="p-2 rounded-full border border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
