import { Award, CheckCircle2, CreditCard, Download, IdCard, Printer, ShieldAlert, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { downloadAuthenticatedFile } from '../../lib/api';
import { studentApi, type StudentOverviewResponse } from '../../lib/studentApi';
import { formatExamType } from '../../lib/uiLabels';

export function StudentKtpuPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<StudentOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    if (!user) return;
    setDownloading(true);
    setError(null);
    try {
      await downloadAuthenticatedFile(
        '/api/v1/academic/student/ktpu/pdf',
        `KTPU-${user.mahasiswaProfile?.nim ?? 'mahasiswa'}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh PDF KTPU');
    } finally {
      setDownloading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    studentApi
      .getStudentOverview()
      .then((res) => setOverview(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat data KTPU'))
      .finally(() => setLoading(false));
  }, []);

  if (!user) return null;

  const nowMs = Date.now();

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            e-KTM &amp; Kartu Tanda Peserta Ujian (KTPU)
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Identitas resmi mahasiswa STIEPI dan jadwal ujian (Quiz, UTS, UAS) lintas mata kuliah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Mengunduh...' : 'Unduh PDF Resmi'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak KTPU / e-KTM
          </button>
        </div>
      </div>

      {/* Info Banner ala MyUT */}
      <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-900 font-medium print:hidden">
        Jika informasi mengenai KTPU belum tersedia atau belum lengkap karena masih dalam proses
        penjadwalan program studi, mohon diperiksa secara berkala.
      </div>

      {/* e-KTM Digital Card */}
      <div className="bg-gradient-to-br from-[#18181B] via-[#1E293B] to-[#DC171F] text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <IdCard className="w-5 h-5 text-red-300" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-red-200">
                KARTU TANDA MAHASISWA DIGITAL (e-KTM) // STIEPI PADANG
              </span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
              {user.nama_lengkap}
            </h2>
            <div className="flex flex-wrap gap-3 text-xs font-mono">
              <span className="px-3 py-1 rounded-full bg-white/15">
                NIM: {user.mahasiswaProfile?.nim ?? '-'}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15">
                PRODI: {user.mahasiswaProfile?.prodi?.namaProdi ?? '-'} (
                {user.mahasiswaProfile?.prodi?.jenjang ?? 'S1'})
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15">
                ANGKATAN: {user.mahasiswaProfile?.angkatan ?? '-'}
              </span>
            </div>
          </div>

          <div className="bg-white/10 border border-white/20 rounded-2xl p-4 min-w-[200px] space-y-1.5 text-xs">
            <div className="font-mono text-[10px] uppercase text-red-200">Status Akademik</div>
            <div className="flex items-center gap-1.5 font-display font-bold text-base uppercase text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              {user.mahasiswaProfile?.statusAkademik ?? 'AKTIF'}
            </div>
            <div className="font-mono text-[11px] text-zinc-300 truncate">{user.email}</div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {overview && (overview.draft_krs_count ?? 0) > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            Anda memiliki <strong>{overview.draft_krs_count} mata kuliah berstatus draft</strong> yang
            belum disetujui Dosen PA. Mata kuliah draft belum masuk ke daftar ujian KTPU.
          </span>
          <Link
            to="/dashboard/krs"
            className="px-3.5 py-1.5 rounded-full bg-amber-800 text-white font-mono text-[10px] font-bold uppercase shrink-0"
          >
            Cek Status KRS
          </Link>
        </div>
      )}

      {/* Card Informasi Ujian ala MyUT */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <div className="font-mono text-[10px] uppercase text-zinc-400">Masa Registrasi</div>
          <div className="font-bold text-[#18181B] mt-0.5">
            {user.mahasiswaProfile?.angkatan ? `${user.mahasiswaProfile.angkatan} Ganjil` : 'Aktif'}
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase text-zinc-400">Total Ujian Terdaftar</div>
          <div className="font-bold text-[#18181B] mt-0.5">{overview?.exams.length ?? 0} Ujian</div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase text-zinc-400">Ujian Siap / Eligible</div>
          <div className="font-bold text-emerald-700 mt-0.5">
            {overview?.exams.filter((e) => e.eligible_by_attendance).length ?? 0} Ujian
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase text-zinc-400">Syarat Kehadiran Min.</div>
          <div className="font-bold text-[#18181B] mt-0.5">
            {overview?.min_attendance_percent ?? 75}%
          </div>
        </div>
      </div>

      {/* KTPU Exam Schedule */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-extrabold text-lg uppercase">
              Daftar Jadwal &amp; Kelayakan Ujian (KTPU)
            </h2>
          </div>
          {overview && (
            <span className="font-mono text-[11px] text-zinc-500">
              Syarat Kehadiran Minimal: {overview.min_attendance_percent}%
            </span>
          )}
        </div>

        {loading ? (
          <div className="py-8 text-center font-mono text-xs text-zinc-500">
            Memuat jadwal ujian KTPU...
          </div>
        ) : !overview || overview.exams.length === 0 ? (
          <p className="text-sm text-zinc-500 py-4">
            Belum ada jadwal ujian (Quiz / UTS / UAS) pada kelas yang Anda ambil.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[11px] uppercase text-zinc-500">
                  <th className="py-3 pr-4">Mata Kuliah</th>
                  <th className="py-3 pr-4">Ujian</th>
                  <th className="py-3 pr-4">Jadwal Pelaksanaan</th>
                  <th className="py-3 pr-4">Kehadiran</th>
                  <th className="py-3">Status / Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {overview.exams.map((ex) => {
                  const startMs = new Date(ex.window_start).getTime();
                  const endMs = new Date(ex.window_end).getTime();
                  const isOpen = nowMs >= startMs && nowMs <= endMs;
                  const isUpcoming = nowMs < startMs;
                  const done = ex.attempt && ex.attempt.status !== 'in_progress';

                  return (
                    <tr key={ex.id} className="align-top">
                      <td className="py-3.5 pr-4">
                        <div className="font-mono font-bold text-[#DC171F]">{ex.kode_mk}</div>
                        <div className="font-bold text-sm text-[#18181B]">{ex.nama_mk}</div>
                        <div className="text-zinc-500">
                          {ex.sks} SKS • Kelas {ex.nama_kelas}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="inline-block font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#F7F5F0] mb-1">
                          {formatExamType(ex.tipe)}
                        </span>
                        <div className="font-medium text-[#18181B]">{ex.judul}</div>
                        <div className="text-zinc-500">{ex.durasi_menit} menit</div>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-[11px] text-zinc-600">
                        <div>Mulai: {new Date(ex.window_start).toLocaleString('id-ID')}</div>
                        <div>Selesai: {new Date(ex.window_end).toLocaleString('id-ID')}</div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-mono font-bold text-[#18181B]">
                          {ex.attendance_percent}%
                        </div>
                        {typeof ex.running_sessions_count === 'number' &&
                          typeof ex.total_sessions_count === 'number' && (
                            <div className="font-mono text-[10px] text-zinc-500">
                              {ex.running_sessions_count}/{ex.total_sessions_count} sesi terbuka
                            </div>
                          )}
                        {ex.eligible_by_attendance ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" /> Layak
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-amber-700">
                            <ShieldAlert className="w-3 h-3" /> Kurang (&lt;
                            {overview.min_attendance_percent}%)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5">
                        {done ? (
                          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-700">
                            <Award className="w-4 h-4" />
                            <span>
                              Selesai
                              {ex.attempt?.skor_akhir !== null
                                ? ` (${ex.attempt?.skor_akhir})`
                                : ''}
                            </span>
                          </div>
                        ) : isOpen ? (
                          <Link
                            to={`/ujian/${ex.id}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#DC171F] text-white font-mono text-[11px] font-bold uppercase hover:bg-red-700"
                          >
                            <Timer className="w-3.5 h-3.5" /> Mulai Ujian
                          </Link>
                        ) : isUpcoming ? (
                          <span className="inline-block font-mono text-[11px] px-3 py-1 rounded-full bg-zinc-100 text-zinc-600">
                            Terjadwal
                          </span>
                        ) : (
                          <span className="inline-block font-mono text-[11px] px-3 py-1 rounded-full bg-red-50 text-red-700">
                            Jendela Berakhir
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
