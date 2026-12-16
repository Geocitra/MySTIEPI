import type { UserRole } from '@mystiepi/shared';
import { Link } from 'react-router-dom';
import type { AcademyOverviewResponse, AdminOverviewResponse } from '../../lib/adminApi';
import type { AssessorOverviewResponse, AssessorSkemaItem } from '../../lib/lecturerApi';
import { AdminSemesterChecklistCard } from './AdminSemesterChecklistCard';

interface StaffAdminDashboardSectionProps {
  role: UserRole;
  assessorOverview: AssessorOverviewResponse | null;
  assessorSkemas: AssessorSkemaItem[];
  adminOverview: AdminOverviewResponse | null;
  academyOverview: AcademyOverviewResponse | null;
}

export function StaffAdminDashboardSection({
  role,
  assessorOverview,
  assessorSkemas,
  adminOverview,
  academyOverview,
}: StaffAdminDashboardSectionProps) {
  return (
    <>
      {role === 'instruktur_asesor' && assessorOverview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/dashboard/asesor"
            className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-violet-600 transition-colors"
          >
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Skema Tugas
            </div>
            <div className="font-display font-extrabold text-3xl text-[#18181B] mt-1">
              {assessorOverview.assigned_skemas}
            </div>
          </Link>
          <Link
            to="/dashboard/asesor"
            className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-violet-600 transition-colors"
          >
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Program Pelatihan
            </div>
            <div className="font-display font-extrabold text-3xl text-[#DC171F] mt-1">
              {assessorOverview.training_skemas}
            </div>
          </Link>
          <Link
            to="/dashboard/asesor"
            className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-violet-600 transition-colors"
          >
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Antrean Pra-Asesmen
            </div>
            <div className="font-display font-extrabold text-3xl text-amber-700 mt-1">
              {assessorOverview.pending_pra_asesmen}
            </div>
          </Link>
          <Link
            to="/dashboard/asesor"
            className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-violet-600 transition-colors"
          >
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Antrean Review UJK
            </div>
            <div className="font-display font-extrabold text-3xl text-emerald-700 mt-1">
              {assessorOverview.pending_uji_reviews}
            </div>
          </Link>
        </div>
      )}

      {role === 'instruktur_asesor' && assessorSkemas.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-sm uppercase">
              Skema Pelatihan &amp; LSP Aktif ({assessorSkemas.length})
            </h2>
            <Link
              to="/dashboard/asesor"
              className="font-mono text-xs font-bold uppercase text-[#DC171F] hover:underline"
            >
              Buka Workspace Asesor →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {assessorSkemas.slice(0, 6).map((s) => (
              <Link
                key={s.id}
                to="/dashboard/asesor"
                className="p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 text-xs space-y-1"
              >
                <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                  {s.programKind} • {s.deliveryMode}
                </div>
                <div className="font-bold text-[#18181B] truncate">{s.namaSkema}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {(role === 'admin_akademik' ||
        role === 'admin_keuangan' ||
        role === 'admin_kemahasiswaan' ||
        role === 'super_admin') &&
        adminOverview && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-lg uppercase">
              {role === 'admin_keuangan'
                ? 'Radar Direktorat Keuangan (BAUK)'
                : role === 'admin_kemahasiswaan'
                  ? 'Radar Admisi & Kemahasiswaan'
                  : 'Radar Antrean Biro Akademik'}
            </h2>
            {adminOverview.active_tahun_akademik && (
              <span className="font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                Semester Aktif: {adminOverview.active_tahun_akademik.nama}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {(role === 'admin_kemahasiswaan' || role === 'super_admin') && (
              <>
                <Link
                  to="/dashboard/admin/akademik?tab=pmb"
                  className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#DC171F] transition-colors"
                >
                  <div className="font-mono text-[11px] uppercase text-zinc-500">PMB Menunggu</div>
                  <div className="font-display font-extrabold text-2xl text-[#DC171F] mt-1">
                    {adminOverview.pmb_pending_count}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-1">Seleksi &amp; Konversi NIM →</div>
                </Link>
                <Link
                  to="/dashboard/admin/akademik?tab=layanan"
                  className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#DC171F] transition-colors"
                >
                  <div className="font-mono text-[11px] uppercase text-zinc-500">Tiket PPID Open</div>
                  <div className="font-display font-extrabold text-2xl text-amber-600 mt-1">
                    {adminOverview.tickets_open_count}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-1">Balas Layanan Publik →</div>
                </Link>
                <Link
                  to="/dashboard/admin/akademik?tab=layanan"
                  className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#DC171F] transition-colors"
                >
                  <div className="font-mono text-[11px] uppercase text-zinc-500">
                    Ubah Data Pending
                  </div>
                  <div className="font-display font-extrabold text-2xl text-rose-700 mt-1">
                    {adminOverview.data_change_pending_count}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-1">Review Berkas Mahasiswa →</div>
                </Link>
              </>
            )}
            {(role === 'admin_akademik' || role === 'super_admin') && (
              <Link
                to="/dashboard/admin/akademik?tab=kontrol"
                className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#DC171F] transition-colors"
              >
                <div className="font-mono text-[11px] uppercase text-zinc-500">Kelas Aktif</div>
                <div className="font-display font-extrabold text-2xl text-[#18181B] mt-1">
                  {adminOverview.active_kelas_count}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">Monitor BAP &amp; Nilai →</div>
              </Link>
            )}
            {role === 'admin_keuangan' && (
              <Link
                to="/dashboard/admin/akademik?tab=tuition"
                className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#DC171F] transition-colors"
              >
                <div className="font-mono text-[11px] uppercase text-zinc-500">Tagihan &amp; SPP</div>
                <div className="font-display font-extrabold text-2xl text-emerald-700 mt-1">
                  BAUK
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">Kelola Tagihan SPP →</div>
              </Link>
            )}
          </div>
          {(role === 'admin_akademik' || role === 'super_admin') && (
            <AdminSemesterChecklistCard overview={adminOverview} />
          )}
        </div>
      )}

      {role === 'admin_academy' && academyOverview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/dashboard/admin/academy?tab=skema"
            className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-[#DC171F] transition-colors"
          >
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Skema Published
            </div>
            <div className="font-display font-extrabold text-3xl text-[#18181B] mt-1">
              {academyOverview.published_skemas} / {academyOverview.total_skemas}
            </div>
          </Link>
          <Link
            to="/dashboard/admin/academy?tab=ujian"
            className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-[#DC171F] transition-colors"
          >
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Peserta Aktif
            </div>
            <div className="font-display font-extrabold text-3xl text-[#DC171F] mt-1">
              {academyOverview.active_enrollments}
            </div>
          </Link>
          <Link
            to="/dashboard/admin/academy?tab=ujian"
            className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-[#DC171F] transition-colors"
          >
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Antrean Review Asesor
            </div>
            <div className="font-display font-extrabold text-3xl text-amber-700 mt-1">
              {academyOverview.pending_assessor_reviews}
            </div>
          </Link>
          <Link
            to="/dashboard/admin/academy?tab=sertifikat"
            className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-[#DC171F] transition-colors"
          >
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Sertifikat Aktif
            </div>
            <div className="font-display font-extrabold text-3xl text-emerald-700 mt-1">
              {academyOverview.active_certificates}
            </div>
          </Link>
        </div>
      )}
    </>
  );
}
