import { ArrowLeft, Award, BookOpen, Calculator, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentApi, type IpsResult } from '../../lib/studentApi';

export function StudentNilaiUjianPage() {
  const [data, setData] = useState<IpsResult | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    studentApi
      .getMyIps(selectedPeriod || undefined)
      .then((res) => {
        setData(res.data);
        if (!selectedPeriod && res.data.selected_period_id) {
          setSelectedPeriod(res.data.selected_period_id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat daftar nilai'))
      .finally(() => setLoading(false));
  }, [selectedPeriod]);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard/lkam"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-zinc-500 hover:text-[#18181B] mb-2 print:hidden"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke LKAM Kumulatif
          </Link>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            Daftar Nilai Ujian &amp; IPS
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-1">
            Ringkasan Indeks Prestasi Semester (IPS) dan hasil nilai ujian per masa registrasi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          disabled={!data || data.grades.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 disabled:opacity-40 cursor-pointer print:hidden"
        >
          <Printer className="w-3.5 h-3.5" /> Cetak Daftar Nilai
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs space-y-1">
              <div className="font-mono text-[10px] uppercase text-zinc-500">
                {data.mahasiswa.nim} • {data.mahasiswa.prodi.jenjang}{' '}
                {data.mahasiswa.prodi.namaProdi}
              </div>
              <div className="font-display font-bold text-base text-[#18181B]">
                {data.mahasiswa.nama_lengkap}
              </div>
              <div className="font-mono text-[11px] text-zinc-500">
                Angkatan {data.mahasiswa.angkatan} • Unit Kampus: STIEPI Padang
              </div>
            </div>

            <div className="flex items-center gap-2 print:hidden">
              <label
                htmlFor="masa-ujian-select"
                className="font-mono text-[11px] font-bold uppercase text-zinc-600"
              >
                Pilih Masa Ujian:
              </label>
              <select
                id="masa-ujian-select"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="px-3.5 py-2 rounded-full border border-zinc-300 bg-white text-xs font-semibold outline-none focus:border-[#1D4ED8]"
              >
                {data.periods.length === 0 ? (
                  <option value="">Belum ada masa ujian</option>
                ) : (
                  data.periods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.kode} — {p.nama}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-[#18181B] text-white rounded-2xl p-5">
              <div className="font-mono text-[11px] uppercase text-zinc-400">
                Indeks Prestasi Semester
              </div>
              <div className="font-display font-extrabold text-3xl mt-1">
                {data.summary.ips.toFixed(2)}
              </div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl p-5">
              <div className="font-mono text-[11px] uppercase text-zinc-500 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8]" /> SKS Diambil
              </div>
              <div className="font-display font-extrabold text-3xl mt-1">
                {data.summary.total_sks_diambil}
              </div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl p-5">
              <div className="font-mono text-[11px] uppercase text-zinc-500 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#1D4ED8]" /> SKS Lulus
              </div>
              <div className="font-display font-extrabold text-3xl mt-1">
                {data.summary.total_sks_lulus}
              </div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl p-5">
              <div className="font-mono text-[11px] uppercase text-zinc-500 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#1D4ED8]" /> Total Mutu
              </div>
              <div className="font-display font-extrabold text-3xl mt-1">
                {data.summary.total_mutu}
              </div>
            </div>
          </div>
        </>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs text-zinc-500">
          Memuat daftar nilai ujian...
        </div>
      ) : (
        data && (
          <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#F7F5F0] font-mono uppercase text-[11px] text-zinc-600">
                  <tr>
                    <th className="p-4">#</th>
                    <th className="p-4">Kode Mata Kuliah</th>
                    <th className="p-4">Nama Mata Kuliah</th>
                    <th className="p-4">SKS</th>
                    <th className="p-4">Skor</th>
                    <th className="p-4">Nilai</th>
                    <th className="p-4">Mutu</th>
                    <th className="p-4">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {data.grades.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-zinc-500">
                        Data nilai tidak ditemukan pada masa ujian ini.
                      </td>
                    </tr>
                  ) : (
                    data.grades.map((row, idx) => (
                      <tr key={`${row.kode_mk}-${idx}`}>
                        <td className="p-4 font-mono text-zinc-500">{idx + 1}</td>
                        <td className="p-4 font-mono font-bold">{row.kode_mk}</td>
                        <td className="p-4 font-medium">{row.nama_mk}</td>
                        <td className="p-4 font-mono">{row.sks}</td>
                        <td className="p-4 font-mono">{row.skor_total}</td>
                        <td className="p-4 font-mono font-bold">{row.nilai_huruf}</td>
                        <td className="p-4 font-mono">
                          {(row.is_lulus ? row.sks * row.bobot_mutu : 0).toFixed(2)}
                        </td>
                        <td className="p-4">
                          <span
                            className={`font-mono font-bold px-2.5 py-0.5 rounded-full ${
                              row.is_lulus
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {row.is_lulus ? 'LULUS' : 'TIDAK LULUS'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </section>
  );
}
