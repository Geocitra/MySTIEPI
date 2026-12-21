import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  IdCard,
  Timer,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { MyTransactionItem, SessionUser } from '../../lib/api';
import { formatExamType } from '../../lib/uiLabels';
import type {
  KrsEnrollmentItem,
  LkamResult,
  StudentOverviewResponse,
} from '../../lib/studentApi';
import type { PaymentModalData } from '../billing/PaymentModal';
import { QuickMenuSearch } from './QuickMenuSearch';
import { StudentBerandaCoursesBillingSection } from './StudentBerandaCoursesBillingSection';

interface StudentBerandaViewProps {
  user: SessionUser;
  krsList: KrsEnrollmentItem[];
  lkam: LkamResult | null;
  overview: StudentOverviewResponse | null;
  myTransactions: MyTransactionItem[];
  onOpenPayment: (data: PaymentModalData) => void;
}

export function StudentBerandaView({
  user,
  krsList,
  lkam,
  overview,
  myTransactions,
  onOpenPayment,
}: StudentBerandaViewProps) {
  const activeCourses = useMemo(
    () => krsList.filter((item) => item.status === 'approved'),
    [krsList]
  );

  const firstPendingTask = overview?.upcoming_tasks[0];

  const learningTiles = [
    {
      label: 'Daftar Kelas LMS',
      sub: `${activeCourses.length} MK Aktif`,
      to: '/elearning',
      icon: GraduationCap,
    },
    {
      label: 'Registrasi KRS',
      sub: `${krsList.filter((k) => k.status === 'draft').length} Draf • ${activeCourses.length} Aktif`,
      to: '/dashboard/krs',
      icon: BookOpen,
    },
    {
      label: 'Upload Tugas',
      sub: overview ? `${overview.upcoming_tasks.length} Tenggat` : 'Tugas Kuliah',
      to: firstPendingTask
        ? `/elearning/kelas/${firstPendingTask.kelas_id}/tugas`
        : '/elearning',
      icon: ClipboardList,
    },
    {
      label: 'KTPU & e-KTM',
      sub: 'Kartu Ujian',
      to: '/dashboard/ktpu',
      icon: IdCard,
    },
    {
      label: 'LKAM & Nilai',
      sub: `IPK ${lkam ? lkam.summary.ipk.toFixed(2) : '0.00'}`,
      to: '/dashboard/lkam',
      icon: Award,
    },
  ];

  const tutonReadyCount = activeCourses.filter(
    (c) => c.ikutTuton !== false && Boolean(c.tutonActivatedAt)
  ).length;

  return (
    <div className="space-y-6">
      {/* 0. Peta Alur Semester Mahasiswa (Hulu ke Hilir) */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
        <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#DC171F] mb-3">
          ALUR PERKULIAHAN SEMESTER
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <Link
            to="/dashboard/krs"
            className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 transition-colors"
          >
            <div>
              <div className="font-mono text-[10px] font-bold text-zinc-500">1. REGISTRASI KRS</div>
              <div className="font-bold text-[#18181B]">{activeCourses.length} MK Disetujui</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          </Link>
          <Link
            to="/dashboard/tuton"
            className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 transition-colors"
          >
            <div>
              <div className="font-mono text-[10px] font-bold text-zinc-500">2. KESEDIAAN TUTON</div>
              <div className="font-bold text-[#18181B]">
                {tutonReadyCount}/{activeCourses.length} Kelas Siap
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          </Link>
          <Link
            to="/elearning"
            className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#DC171F]/10 border border-[#DC171F]/30 hover:bg-[#DC171F]/15 transition-colors"
          >
            <div>
              <div className="font-mono text-[10px] font-bold text-[#DC171F]">3. MASUK KELAS LMS</div>
              <div className="font-bold text-[#18181B]">Pilih Mata Kuliah</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-[#DC171F] shrink-0" />
          </Link>
          <Link
            to={
              firstPendingTask
                ? `/elearning/kelas/${firstPendingTask.kelas_id}/tugas`
                : '/elearning'
            }
            className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 transition-colors"
          >
            <div>
              <div className="font-mono text-[10px] font-bold text-zinc-500">4. SESI &amp; TUGAS</div>
              <div className="font-bold text-[#18181B]">
                {overview?.upcoming_tasks.length ?? 0} Tugas Menanti
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          </Link>
        </div>
      </div>

      {/* 1. Perkembangan Akademik + Semi-Circle Gauge IPK (Paling Atas) */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-sm uppercase">
              Perkembangan Akademik
            </h2>
          </div>
          <Link
            to="/dashboard/lkam"
            className="px-4 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[11px] font-bold uppercase hover:bg-zinc-800 transition-colors"
          >
            Lihat LKAM →
          </Link>
        </div>

        {(() => {
          const ipkVal = lkam ? Number(lkam.summary.ipk ?? 0) : 0;
          const ipkRatio = Math.min(1, Math.max(0, ipkVal / 4));
          const arcLength = 201.06;
          const dashOffset = arcLength * (1 - ipkRatio);
          return (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-4 flex flex-col items-center justify-center">
                <div className="relative w-44 h-28 flex items-end justify-center">
                  <svg viewBox="0 0 160 96" className="w-full h-full overflow-visible">
                    <defs>
                      <linearGradient id="ipkGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#DB2777" />
                        <stop offset="50%" stopColor="#6366F1" />
                        <stop offset="100%" stopColor="#DC171F" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 16 84 A 64 64 0 0 1 144 84"
                      fill="none"
                      stroke="#E4E4E7"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 16 84 A 64 64 0 0 1 144 84"
                      fill="none"
                      stroke="url(#ipkGaugeGrad)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={arcLength}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <div className="absolute bottom-1 text-center">
                    <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                      IPK
                    </div>
                    <div className="font-display font-extrabold text-3xl text-[#18181B] leading-none">
                      {ipkVal.toFixed(2)}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-[11px] font-semibold text-zinc-600 mt-1">
                  Angkatan {user.mahasiswaProfile?.angkatan ?? '-'}
                </div>
              </div>

              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 border border-zinc-200 rounded-2xl bg-[#F7F5F0]/60">
                <div className="p-4 text-center sm:text-left">
                  <div className="font-mono text-[10px] uppercase text-zinc-500">SKS Lulus</div>
                  <div className="font-display font-extrabold text-2xl text-[#18181B] mt-1">
                    {lkam?.summary.total_sks_lulus ?? 0}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">Kredit diakui LKAM</div>
                </div>
                <div className="p-4 text-center sm:text-left">
                  <div className="font-mono text-[10px] uppercase text-zinc-500">MK Aktif</div>
                  <div className="font-display font-extrabold text-2xl text-[#DC171F] mt-1">
                    {lkam?.summary.total_mk_diambil ?? activeCourses.length}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">Terdaftar semester ini</div>
                </div>
                <div className="p-4 text-center sm:text-left">
                  <div className="font-mono text-[10px] uppercase text-zinc-500">
                    Status Mahasiswa
                  </div>
                  <div className="inline-flex items-center gap-1.5 font-display font-bold text-base uppercase text-emerald-700 mt-2">
                    <CheckCircle2 className="w-4 h-4" />
                    {user.mahasiswaProfile?.statusAkademik ?? 'AKTIF'}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">Registrasi aktif</div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Radar Tugas & Jadwal Ujian / KTPU */}
      {overview && (overview.upcoming_tasks.length > 0 || overview.exams.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-amber-600" />
                <h2 className="font-display font-extrabold text-sm uppercase">
                  Radar Tugas &amp; Tenggat Terdekat
                </h2>
              </div>
              <span className="font-mono text-[11px] text-zinc-500">
                {overview.upcoming_tasks.length} belum dikumpul
              </span>
            </div>
            {overview.upcoming_tasks.length === 0 ? (
              <p className="text-xs text-zinc-500">Semua tugas aktif sudah dikumpulkan.</p>
            ) : (
              <div className="space-y-2">
                {overview.upcoming_tasks.slice(0, 4).map((t) => (
                  <Link
                    key={t.id}
                    to={`/elearning/kelas/${t.kelas_id}/tugas`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                        {t.kode_mk} • {t.nama_mk}
                      </div>
                      <div className="font-bold text-xs text-[#18181B] truncate">{t.judul}</div>
                    </div>
                    <div className="text-right shrink-0 font-mono text-[10px] text-zinc-600">
                      {new Date(t.deadline_at).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#DC171F]" />
                <h2 className="font-display font-extrabold text-sm uppercase">
                  Jadwal Ujian &amp; KTPU
                </h2>
              </div>
              <Link
                to="/dashboard/ktpu"
                className="font-mono text-[11px] font-bold uppercase text-[#DC171F] hover:underline"
              >
                Buka KTPU →
              </Link>
            </div>
            {overview.exams.length === 0 ? (
              <p className="text-xs text-zinc-500">Belum ada jadwal ujian pada semester ini.</p>
            ) : (
              <div className="space-y-2">
                {overview.exams.slice(0, 4).map((ex) => (
                  <Link
                    key={ex.id}
                    to={ex.kelas_id ? `/elearning/kelas/${ex.kelas_id}/ujian` : '/dashboard/ktpu'}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                        {ex.kode_mk} • {formatExamType(ex.tipe)}
                      </div>
                      <div className="font-bold text-xs text-[#18181B] truncate">{ex.judul}</div>
                    </div>
                    <div className="text-right shrink-0 font-mono text-[10px] text-zinc-600">
                      {new Date(ex.window_start).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pendukung Belajar & Akses Cepat (Dipindah ke Bawah) */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
              PENDUKUNG BELAJAR // AKSES CEPAT
            </div>
            <h2 className="font-display font-bold text-base uppercase text-[#18181B]">
              Layanan Perkuliahan &amp; Akademik
            </h2>
          </div>
          <QuickMenuSearch activeCourses={activeCourses} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {learningTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.label}
                to={tile.to}
                className="group p-3.5 rounded-xl bg-[#F7F5F0] hover:bg-[#18181B] hover:text-white transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-4 h-4 text-[#DC171F] group-hover:text-red-300" />
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div>
                  <div className="font-bold text-xs leading-snug">{tile.label}</div>
                  <div className="font-mono text-[10px] text-zinc-500 group-hover:text-zinc-300 mt-0.5">
                    {tile.sub}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <StudentBerandaCoursesBillingSection
        activeCourses={activeCourses}
        myTransactions={myTransactions}
        onOpenPayment={onOpenPayment}
      />
    </div>
  );
}
