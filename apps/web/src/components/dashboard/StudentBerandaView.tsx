import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  IdCard,
  Timer,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MyTransactionItem, SessionUser } from '../../lib/api';
import type {
  KrsEnrollmentItem,
  LkamResult,
  StudentOverviewResponse,
} from '../../lib/studentApi';
import type { PaymentModalData } from '../billing/PaymentModal';
import { QuickMenuSearch } from './QuickMenuSearch';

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
  const [activeTab, setActiveTab] = useState<'courses' | 'billing'>('courses');
  const [courseFilter, setCourseFilter] = useState<string>('ALL');

  const activeCourses = useMemo(
    () => krsList.filter((item) => item.status === 'approved'),
    [krsList]
  );

  const visibleCourses = useMemo(() => {
    if (courseFilter === 'ALL') return activeCourses;
    return activeCourses.filter((c) => c.kelas.id === courseFilter);
  }, [activeCourses, courseFilter]);

  const firstCourseId = activeCourses[0]?.kelas.id;

  const learningTiles = [
    {
      label: 'Bahan Ajar & KRS',
      sub: `${activeCourses.length} MK Aktif`,
      to: '/dashboard/krs',
      icon: BookOpen,
    },
    {
      label: 'Tutorial Online',
      sub: firstCourseId ? 'Masuk Sesi 1–8' : 'Pilih Kelas',
      to: firstCourseId ? `/dashboard/kelas/${firstCourseId}/sesi` : '/dashboard/krs',
      icon: GraduationCap,
    },
    {
      label: 'Upload Tugas',
      sub: overview ? `${overview.upcoming_tasks.length} Tenggat` : 'Tugas Kuliah',
      to: firstCourseId ? `/dashboard/kelas/${firstCourseId}/tugas` : '/dashboard/krs',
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

  return (
    <div className="space-y-6">
      {/* 1. Perkembangan Akademik + Semi-Circle Gauge IPK (Paling Atas) */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#1D4ED8]" />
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
                        <stop offset="100%" stopColor="#1D4ED8" />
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
                  <div className="font-display font-extrabold text-2xl text-[#1D4ED8] mt-1">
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
                    to={`/dashboard/kelas/${t.kelas_id}/tugas`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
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
                <Timer className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="font-display font-extrabold text-sm uppercase">
                  Jadwal Ujian &amp; KTPU
                </h2>
              </div>
              <Link
                to="/dashboard/ktpu"
                className="font-mono text-[11px] font-bold uppercase text-[#1D4ED8] hover:underline"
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
                    to="/dashboard/ktpu"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
                        {ex.kode_mk} • {ex.tipe}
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
            <div className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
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
                  <Icon className="w-4 h-4 text-[#1D4ED8] group-hover:text-blue-300" />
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

      {/* Tabbed Panel: Mata Kuliah Aktif vs Status Pembayaran (ala MyUT) */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('courses')}
              className={`px-4 py-1.5 rounded-full font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                activeTab === 'courses'
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Mata Kuliah ({activeCourses.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('billing')}
              className={`px-4 py-1.5 rounded-full font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                activeTab === 'billing'
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Status Pembayaran ({myTransactions.length})
            </button>
          </div>

          {activeTab === 'billing' && (
            <Link
              to="/dashboard/billing"
              className="font-mono text-[11px] font-bold uppercase text-[#1D4ED8] hover:underline"
            >
              Buka Info Billing Lengkap →
            </Link>
          )}
          {activeTab === 'courses' && activeCourses.length > 0 && (
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Pilih Daftar Mata Kuliah"
              className="px-3 py-1.5 rounded-full border border-zinc-300 bg-[#F7F5F0] text-xs font-medium outline-none focus:border-[#1D4ED8]"
            >
              <option value="ALL">Semua Mata Kuliah Aktif</option>
              {activeCourses.map((c) => (
                <option key={c.kelas.id} value={c.kelas.id}>
                  {c.kelas.mataKuliah.kodeMk} — {c.kelas.mataKuliah.namaMk}
                </option>
              ))}
            </select>
          )}
        </div>

        {activeTab === 'courses' ? (
          visibleCourses.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              Belum ada mata kuliah aktif pada KRS semester ini.{' '}
              <Link to="/dashboard/krs" className="text-[#1D4ED8] font-bold underline">
                Buka Registrasi KRS
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleCourses.map((item) => (
                <Link
                  key={item.id}
                  to={`/dashboard/kelas/${item.kelas.id}`}
                  className="group bg-[#F7F5F0] border border-zinc-200/80 rounded-2xl p-4 hover:border-[#1D4ED8] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-white text-[#1D4ED8] border border-zinc-200">
                        {item.kelas.mataKuliah.kodeMk}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {item.kelas.mataKuliah.sks} SKS • {item.kelas.namaKelas}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-sm text-[#18181B] group-hover:text-[#1D4ED8]">
                      {item.kelas.mataKuliah.namaMk}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Pengampu: {item.kelas.dosen?.user?.namaLengkap ?? 'Dosen STIEPI'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-zinc-200/80 font-mono text-[11px] font-bold uppercase text-[#18181B] group-hover:text-[#1D4ED8]">
                    <span>Masuk Sesi &amp; Materi</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : myTransactions.length === 0 ? (
          <div className="p-6 text-center text-xs text-zinc-500">
            Belum ada riwayat tagihan atau pembayaran tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#F7F5F0] font-mono uppercase text-[10px] text-zinc-600">
                <tr>
                  <th className="p-3">Nomor Billing</th>
                  <th className="p-3">Jenis</th>
                  <th className="p-3">Nominal</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {myTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="p-3 font-mono font-bold">{tx.orderId}</td>
                    <td className="p-3 font-mono uppercase text-zinc-600">{tx.itemType}</td>
                    <td className="p-3 font-mono">
                      Rp {Number(tx.amount).toLocaleString('id-ID')}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                          tx.status === 'settlement'
                            ? 'bg-emerald-100 text-emerald-800'
                            : tx.status === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {tx.status === 'settlement' ? 'Lunas' : tx.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      {tx.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPayment({
                              transactionId: tx.id,
                              orderId: tx.orderId,
                              amount: Number(tx.amount),
                              itemName: `${tx.itemType} — ${tx.orderId}`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#1D4ED8] text-white font-mono text-[10px] font-bold uppercase cursor-pointer hover:bg-blue-700"
                        >
                          <CreditCard className="w-3 h-3" /> Bayar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
