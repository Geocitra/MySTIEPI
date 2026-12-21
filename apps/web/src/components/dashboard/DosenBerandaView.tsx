import {
  ArrowRight,
  BookCheck,
  ClipboardCheck,
  ClipboardList,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DosenOverviewResponse } from '../../lib/lecturerApi';
import type { KelasKuliahItem } from '../../lib/studentApi';

interface DosenBerandaViewProps {
  overview: DosenOverviewResponse | null;
  fallbackClasses: KelasKuliahItem[];
}

export function DosenBerandaView({ overview, fallbackClasses }: DosenBerandaViewProps) {
  const classesToShow = overview
    ? overview.active_classes
    : fallbackClasses.map((k) => ({
        id: k.id,
        nama_kelas: k.namaKelas,
        kode_mk: k.mataKuliah.kodeMk,
        nama_mk: k.mataKuliah.namaMk,
        sks: k.mataKuliah.sks,
        tahun_akademik: k.tahunAkademik.nama,
        hari: k.hari ?? null,
        jam: k.jamMulai && k.jamSelesai ? `${k.jamMulai} - ${k.jamSelesai}` : null,
        lokasi: k.lokasi ?? null,
        metode: k.metodePembelajaran ?? null,
        enrolled_count: k._count?.enrollments ?? 0,
        total_sesi: 0,
        bap_filled_count: 0,
        mandatory_sesi_count: 0,
      }));

  const firstPendingTugasKelasId = overview?.pending_submissions[0]?.kelas_id;
  const firstPendingDispensasiKelasId = overview?.pending_dispensations[0]?.kelas_id;

  return (
    <div className="space-y-6">
      {/* KPI Antrean Mengajar & Perwalian Dosen */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/dashboard/dosen/perwalian"
          className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-amber-600 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
              KRS Bimbingan PA
            </span>
            <Users className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display font-extrabold text-2xl text-[#18181B]">
            {overview?.draft_krs_advisees_count ?? 0} Draft
          </div>
          <div className="text-[11px] text-zinc-500">Menunggu persetujuan perwalian Anda</div>
        </Link>

        <Link
          to={
            firstPendingTugasKelasId
              ? `/elearning/dosen/kelas/${firstPendingTugasKelasId}/materi`
              : '/elearning'
          }
          className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-amber-600 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
              Tugas Belum Dinilai
            </span>
            <ClipboardList className="w-4 h-4 text-[#DC171F]" />
          </div>
          <div className="font-display font-extrabold text-2xl text-[#18181B]">
            {overview?.submitted_tugas_count ?? 0} Berkas
          </div>
          <div className="text-[11px] text-zinc-500">Kiriman mahasiswa siap diperiksa</div>
        </Link>

        <Link
          to={
            firstPendingDispensasiKelasId
              ? `/elearning/dosen/kelas/${firstPendingDispensasiKelasId}/izin`
              : '/elearning'
          }
          className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-amber-600 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
              Dispensasi Pending
            </span>
            <ShieldAlert className="w-4 h-4 text-amber-700" />
          </div>
          <div className="font-display font-extrabold text-2xl text-[#18181B]">
            {overview?.pending_dispensasi_count ?? 0} Ajuan
          </div>
          <div className="text-[11px] text-zinc-500">Izin presensi / perpanjangan tugas</div>
        </Link>

        <Link
          to={classesToShow[0]?.id ? `/elearning/dosen/kelas/${classesToShow[0].id}/materi` : '/elearning'}
          className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-amber-600 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
              Sesi Tanpa BAP
            </span>
            <BookCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="font-display font-extrabold text-2xl text-[#18181B]">
            {overview?.sesi_without_bap_count ?? 0} Sesi
          </div>
          <div className="text-[11px] text-zinc-500">Pertemuan wajib (1–8) belum diisi BAP</div>
        </Link>
      </div>

      {/* Antrean Aksi Cepat */}
      {overview &&
        (overview.pending_submissions.length > 0 ||
          overview.pending_dispensations.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
              <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
                Antrean Penilaian Tugas Terbaru
              </div>
              {overview.pending_submissions.length === 0 ? (
                <p className="text-xs text-zinc-500">Seluruh kiriman tugas sudah dinilai.</p>
              ) : (
                <div className="space-y-2">
                  {overview.pending_submissions.map((sub) => (
                    <Link
                      key={sub.id}
                      to={`/elearning/dosen/kelas/${sub.kelas_id}/tugas`}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F5F0] hover:bg-amber-50 transition-colors text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#18181B] truncate">
                          {sub.kode_mk} — {sub.tugas_judul}
                        </div>
                        <div className="text-[11px] text-zinc-600">
                          {sub.nama_mahasiswa} (NIM {sub.nim})
                        </div>
                      </div>
                      <span className="font-mono text-[10px] font-bold uppercase text-[#DC171F] shrink-0">
                        Nilai →
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
              <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
                Pengajuan Izin &amp; Dispensasi Menunggu Review
              </div>
              {overview.pending_dispensations.length === 0 ? (
                <p className="text-xs text-zinc-500">Tidak ada pengajuan dispensasi pending.</p>
              ) : (
                <div className="space-y-2">
                  {overview.pending_dispensations.map((disp) => (
                    <Link
                      key={disp.id}
                      to={`/elearning/dosen/kelas/${disp.kelas_id}/izin`}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F5F0] hover:bg-amber-50 transition-colors text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#18181B] truncate">
                          {disp.kode_mk} — Izin {disp.jenis.toUpperCase()} ({disp.target_type})
                        </div>
                        <div className="text-[11px] text-zinc-600">
                          {disp.nama_mahasiswa} (NIM {disp.nim})
                        </div>
                      </div>
                      <span className="font-mono text-[10px] font-bold uppercase text-amber-700 shrink-0">
                        Tinjau →
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      {/* Kelas Pengajaran Diampu */}
      {classesToShow.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-amber-600" />
              <h2 className="font-display font-extrabold text-lg uppercase">
                Kelas Pengajaran Diampu (Portal E-Learning)
              </h2>
            </div>
            <Link
              to="/elearning"
              className="font-mono text-xs font-bold uppercase text-[#DC171F] hover:underline"
            >
              Kelola Semua Kelas →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classesToShow.map((k) => (
              <Link
                key={k.id}
                to={`/elearning/dosen/kelas/${k.id}`}
                className="group bg-white border border-zinc-200 rounded-2xl p-5 hover:border-amber-600 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700">
                      {k.kode_mk}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {k.sks} SKS • Kelas {k.nama_kelas}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#18181B] group-hover:text-amber-700">
                    {k.nama_mk}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Peserta Aktif: {k.enrolled_count} mahasiswa
                    {k.mandatory_sesi_count > 0
                      ? ` • BAP: ${k.bap_filled_count}/${k.mandatory_sesi_count}`
                      : ''}
                  </p>
                  {(k.hari || k.lokasi) && (
                    <p className="font-mono text-[10px] text-zinc-500">
                      {k.hari ?? 'Fleksibel'} {k.jam ? `(${k.jam})` : ''} •{' '}
                      {k.lokasi ?? 'LMS MySTIEPI'}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-zinc-100 font-mono text-[11px] font-bold uppercase text-[#18181B] group-hover:text-amber-700">
                  <span>Buka Ruang Mengajar E-Learning</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
