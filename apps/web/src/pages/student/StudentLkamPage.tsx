import { AlertTriangle, ArrowRight, Award, BookOpen, CheckCircle2, Download, GraduationCap, Printer, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { downloadAuthenticatedFile } from '../../lib/api';
import { studentApi, type GraduationReadinessResult, type LkamResult } from '../../lib/studentApi';
import { LkamCurriculumView } from '../../components/student/LkamCurriculumView';

export function StudentLkamPage() {
  const [lkam, setLkam] = useState<LkamResult | null>(null);
  const [readiness, setReadiness] = useState<GraduationReadinessResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'curriculum' | 'period'>('curriculum');

  const handleDownloadPdf = async () => {
    setDownloading(true);
    setError(null);
    try {
      await downloadAuthenticatedFile(
        '/api/v1/grading/lkam/me/pdf',
        `LKAM-${lkam?.mahasiswa?.nim ?? 'mahasiswa'}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh PDF LKAM');
    } finally {
      setDownloading(false);
    }
  };

  useEffect(() => {
    void Promise.all([studentApi.getMyLkam(), studentApi.getGraduationReadiness()])
      .then(([lkamRes, readinessRes]) => {
        setLkam(lkamRes.data);
        setReadiness(readinessRes.data);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat LKAM'))
      .finally(() => setLoading(false));
  }, []);

  const groupedByPeriod = useMemo(() => {
    if (!lkam) return [];
    const map = new Map<string, LkamResult['transkrip']>();
    for (const row of lkam.transkrip) {
      const list = map.get(row.tahun_akademik) ?? [];
      list.push(row);
      map.set(row.tahun_akademik, list);
    }
    return Array.from(map.entries());
  }, [lkam]);

  const totals = useMemo(() => {
    if (!lkam) return { totalSks: 0, totalMutu: 0 };
    const totalSks =
      lkam.summary.total_sks_diambil ??
      lkam.transkrip.reduce((sum, r) => sum + (r.sks ?? 0), 0);
    const totalMutu =
      lkam.summary.total_mutu ??
      Number(
        lkam.transkrip
          .reduce((sum, r) => sum + (r.sks ?? 0) * r.bobot_mutu, 0)
          .toFixed(2)
      );
    return { totalSks, totalMutu };
  }, [lkam]);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase text-[#DC171F]">
            LEMBAR KEMAJUAN AKADEMIK MAHASISWA (LKAM)
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            Laporan Kemajuan Akademik (LKAM)
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Link
            to="/dashboard/nilai-ujian"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F7F5F0] border border-zinc-300 font-mono text-xs font-bold uppercase hover:bg-zinc-200"
          >
            <span>Daftar Nilai per Masa</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Mengunduh...' : 'Unduh LKAM PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak LKAM
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs text-zinc-500">Memuat transkrip...</div>
      ) : (
        lkam && (
          <>
            {lkam.mahasiswa && (
              <div className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">NIM</div>
                  <div className="font-mono font-bold text-[#18181B] mt-0.5">
                    {lkam.mahasiswa.nim}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Nama Mahasiswa</div>
                  <div className="font-bold text-[#18181B] mt-0.5">
                    {lkam.mahasiswa.nama_lengkap}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Program Studi</div>
                  <div className="font-bold text-[#18181B] mt-0.5">
                    {lkam.mahasiswa.prodi.jenjang} {lkam.mahasiswa.prodi.namaProdi}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Angkatan</div>
                  <div className="font-mono font-bold text-[#18181B] mt-0.5">
                    {lkam.mahasiswa.angkatan} ({lkam.mahasiswa.status_akademik.toUpperCase()})
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#18181B] text-white rounded-2xl p-5">
                <div className="font-mono text-[11px] uppercase text-zinc-400">IPK Kumulatif</div>
                <div className="font-display font-extrabold text-3xl mt-1">
                  {lkam.summary.ipk.toFixed(2)}
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-2xl p-5">
                <div className="font-mono text-[11px] uppercase text-zinc-500 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#DC171F]" /> Total SKS Lulus
                </div>
                <div className="font-display font-extrabold text-3xl mt-1">
                  {lkam.summary.total_sks_lulus}
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-2xl p-5">
                <div className="font-mono text-[11px] uppercase text-zinc-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#DC171F]" /> Total Mata Kuliah
                </div>
                <div className="font-display font-extrabold text-3xl mt-1">
                  {lkam.summary.total_mk_diambil ?? lkam.transkrip.length}
                </div>
              </div>
            </div>

            {lkam.semesters && lkam.semesters.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-zinc-200 rounded-2xl px-4 py-3">
                <div className="text-xs text-zinc-600">
                  Mode Tampilan LKAM:{' '}
                  <strong className="text-[#18181B]">
                    {viewMode === 'curriculum'
                      ? 'Kurikulum 8 Semester'
                      : 'Riwayat per Masa Registrasi'}
                  </strong>
                </div>
                <div className="inline-flex rounded-xl bg-[#F7F5F0] p-1 border border-zinc-200">
                  <button
                    type="button"
                    onClick={() => setViewMode('curriculum')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                      viewMode === 'curriculum'
                        ? 'bg-[#18181B] text-white'
                        : 'text-zinc-600 hover:text-[#18181B]'
                    }`}
                  >
                    Kurikulum Semester 1–8
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('period')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                      viewMode === 'period'
                        ? 'bg-[#18181B] text-white'
                        : 'text-zinc-600 hover:text-[#18181B]'
                    }`}
                  >
                    Per Masa Registrasi
                  </button>
                </div>
              </div>
            )}

            {lkam.semesters && lkam.semesters.length > 0 && viewMode === 'curriculum' ? (
              <LkamCurriculumView
                semesters={lkam.semesters}
                sevenRowSummary={lkam.seven_row_summary ?? []}
              />
            ) : groupedByPeriod.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-3xl p-8 text-center text-xs text-zinc-500">
                Belum ada nilai akhir yang difinalisasi.
              </div>
            ) : (
              <div className="space-y-5">
                {groupedByPeriod.map(([periodName, rows]) => (
                  <div
                    key={periodName}
                    className="bg-white border border-zinc-200 rounded-3xl overflow-hidden"
                  >
                    <div className="px-5 py-3 bg-[#18181B] text-white font-mono text-xs font-bold uppercase flex items-center justify-between">
                      <span>MASA REGISTRASI // {periodName}</span>
                      <span>{rows.length} Mata Kuliah</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-[#F7F5F0] font-mono uppercase text-[11px] text-zinc-600">
                          <tr>
                            <th className="p-4">No</th>
                            <th className="p-4">Kode</th>
                            <th className="p-4">Mata Kuliah</th>
                            <th className="p-4">SKS</th>
                            <th className="p-4">Skor</th>
                            <th className="p-4">Nilai (Bobot)</th>
                            <th className="p-4">Mutu</th>
                            <th className="p-4">Kelulusan</th>
                            <th className="p-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {rows.map((row, i) => (
                            <tr key={`${row.kode_mk}-${i}`}>
                              <td className="p-4 font-mono text-zinc-500">{i + 1}</td>
                              <td className="p-4 font-mono font-bold">{row.kode_mk}</td>
                              <td className="p-4 font-medium">{row.nama_mk}</td>
                              <td className="p-4 font-mono">{row.sks}</td>
                              <td className="p-4 font-mono">{row.skor_total}</td>
                              <td className="p-4">
                                <span
                                  className={`font-mono font-bold px-2.5 py-0.5 rounded-full ${
                                    row.is_lulus
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-red-100 text-red-700'
                                  }`}
                                >
                                  {row.nilai_huruf} ({row.bobot_mutu})
                                </span>
                              </td>
                              <td className="p-4 font-mono">
                                {(row.sks * row.bobot_mutu).toFixed(2)}
                              </td>
                              <td className="p-4 font-mono font-bold">
                                {row.is_lulus ? (
                                  <span className="text-emerald-700">LL (Lulus)</span>
                                ) : (
                                  <span className="text-red-700">BL (Belum Lulus)</span>
                                )}
                              </td>
                              <td className="p-4 font-mono text-zinc-600">I</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {/* Academic Summary Footer ala MyUT LKAM */}
                <div className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1 font-mono">
                    <div>
                      Jumlah SKS Diambil: <strong>{totals.totalSks}</strong> • SKS Lulus:{' '}
                      <strong>{lkam.summary.total_sks_lulus}</strong>
                    </div>
                    <div>
                      Jumlah Nilai Mutu: <strong>{totals.totalMutu}</strong> • Formula IPK:{' '}
                      <strong>
                        {totals.totalMutu} : {totals.totalSks || 1} ={' '}
                        {lkam.summary.ipk.toFixed(2)}
                      </strong>
                    </div>
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500 uppercase">
                    Keterangan: LL = Lulus • BL = Belum Lulus • I = Mata Kuliah Inti • Cek
                    kebenaran data pribadi dan kesesuaian nilai Anda.
                  </div>
                </div>
              </div>
            )}

            {/* Status Kesiapan Kelulusan & Yudisium Terpadu (BL-09) */}
            {readiness && (
              <div className="bg-white border border-zinc-200 rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <GraduationCap className="w-5 h-5 text-[#DC171F]" />
                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                        EVALUASI KELULUSAN TERPADU (MYSTIEPI)
                      </div>
                      <h2 className="font-display font-extrabold text-lg sm:text-xl uppercase">
                        Status Kesiapan Yudisium
                      </h2>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono text-xs font-bold uppercase ${
                      readiness.eligible_for_graduation
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {readiness.eligible_for_graduation ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Memenuhi Syarat Yudisium
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4" /> Belum Memenuhi Syarat
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                  {[
                    {
                      label: 'Total SKS Lulus',
                      met: readiness.criteria.sks.met,
                      detail: `${readiness.criteria.sks.current} / ${readiness.criteria.sks.required} SKS`,
                    },
                    {
                      label: 'IPK Minimal',
                      met: readiness.criteria.ipk.met,
                      detail: `${readiness.criteria.ipk.current.toFixed(2)} / ≥ ${readiness.criteria.ipk.required.toFixed(2)}`,
                    },
                    {
                      label: 'Bebas Nilai Tidak Lulus',
                      met: readiness.criteria.no_failing_grades.met,
                      detail: readiness.criteria.no_failing_grades.met
                        ? 'Semua MK Lulus'
                        : `${readiness.criteria.no_failing_grades.unresolved_courses.length} MK belum lulus`,
                    },
                    {
                      label: 'Sertifikat Four Assets',
                      met: readiness.criteria.four_assets_certificates.met,
                      detail: `${readiness.criteria.four_assets_certificates.current} / ${readiness.criteria.four_assets_certificates.required} sertifikat`,
                    },
                    {
                      label: 'Bebas Tunggakan SPP',
                      met: readiness.criteria.tuition_clear.met,
                      detail: readiness.criteria.tuition_clear.met
                        ? 'Tidak ada tagihan pending'
                        : `${readiness.criteria.tuition_clear.pending_count} tagihan pending`,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`p-3.5 rounded-2xl border ${
                        item.met
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-red-50/60 border-red-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase text-zinc-600">
                        <span>{item.label}</span>
                        {item.met ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-700 shrink-0" />
                        )}
                      </div>
                      <div className="font-bold text-[#18181B] mt-1.5">{item.detail}</div>
                    </div>
                  ))}
                </div>

                {readiness.blocking_reasons.length > 0 && (
                  <div className="rounded-2xl bg-[#F7F5F0] border border-zinc-200 p-4 space-y-2 text-xs">
                    <div className="font-mono text-[11px] font-bold uppercase text-red-700">
                      Persyaratan yang Perlu Dilengkapi:
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-zinc-700">
                      {readiness.blocking_reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                    <div className="pt-1 flex flex-wrap gap-3 print:hidden">
                      {!readiness.criteria.four_assets_certificates.met && (
                        <Link
                          to="/dashboard/academy"
                          className="font-mono font-bold text-[#DC171F] hover:underline"
                        >
                          Lengkapi Sertifikasi LSP (Four Assets) →
                        </Link>
                      )}
                      {!readiness.criteria.tuition_clear.met && (
                        <Link
                          to="/dashboard/billing"
                          className="font-mono font-bold text-[#DC171F] hover:underline"
                        >
                          Selesaikan Tagihan SPP / UKT →
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )
      )}
    </section>
  );
}
