import { ArrowRight, CheckCircle2, CircleDot } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AdminOverviewResponse } from '../../lib/adminApi';

interface AdminSemesterChecklistCardProps {
  overview: AdminOverviewResponse;
}

export function AdminSemesterChecklistCard({ overview }: AdminSemesterChecklistCardProps) {
  const hasActiveTa = Boolean(overview.active_tahun_akademik);
  const hasActiveClasses = overview.active_kelas_count > 0;

  const steps = [
    {
      step: '1. Fondasi Semester',
      title: 'Tahun Akademik & Kalender',
      statusText: hasActiveTa
        ? `TA Aktif: ${overview.active_tahun_akademik!.kode}`
        : 'Belum ada TA Aktif',
      done: hasActiveTa,
      to: '/dashboard/admin/akademik?tab=kalender_ta',
    },
    {
      step: '2. Kurikulum & Prodi',
      title: 'Program Studi & Mata Kuliah',
      statusText: 'Kelola Prodi & daftar MK',
      done: hasActiveTa,
      to: '/dashboard/admin/akademik?tab=akademik',
    },
    {
      step: '3. Admisi & Mahasiswa',
      title: 'PMB, Berkas & Dosen PA',
      statusText:
        overview.pmb_pending_count > 0
          ? `${overview.pmb_pending_count} pendaftar menunggu`
          : 'Seleksi & PA terkendali',
      done: overview.pmb_pending_count === 0,
      to: '/dashboard/admin/akademik?tab=pmb',
    },
    {
      step: '4. Kelas & Jadwal',
      title: 'Kelas Kuliah & Import KRS',
      statusText: `${overview.active_kelas_count} kelas terbuka`,
      done: hasActiveClasses,
      to: '/dashboard/admin/akademik?tab=kelas_jadwal',
    },
    {
      step: '5. Keuangan Semester',
      title: 'Tagihan & Verifikasi SPP',
      statusText: 'Kelola tagihan SPP aktif',
      done: hasActiveTa && hasActiveClasses,
      to: '/dashboard/admin/akademik?tab=tuition',
    },
    {
      step: '6. Monitoring & Kontrol',
      title: 'Rekap BAP, Jadwal & Nilai',
      statusText: 'Pantau perkuliahan berjalan',
      done: hasActiveClasses,
      to: '/dashboard/admin/akademik?tab=kontrol',
    },
  ];

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#DC171F]">
            ALUR SEKUENSIAL BIRO AKADEMIK (HULU → HILIR)
          </div>
          <h3 className="font-display font-bold text-sm uppercase text-[#18181B]">
            Panduan Urutan Operasional Semester
          </h3>
        </div>
        <Link
          to="/dashboard/admin/akademik?tab=berkas_kalender"
          className="font-mono text-[11px] font-bold uppercase text-[#DC171F] hover:underline"
        >
          Kebijakan &amp; Kalender →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
        {steps.map((item) => (
          <Link
            key={item.step}
            to={item.to}
            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 transition-colors"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-zinc-600">
                {item.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                ) : (
                  <CircleDot className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                )}
                <span>{item.step}</span>
              </div>
              <div className="font-bold text-[#18181B] truncate">{item.title}</div>
              <div className="text-[11px] text-zinc-500 truncate">{item.statusText}</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}
