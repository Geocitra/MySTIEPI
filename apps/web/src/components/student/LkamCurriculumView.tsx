import { useMemo, useState } from 'react';
import type { LkamSemesterGroup, LkamSummaryFormulaRow } from '../../lib/studentApi';

interface LkamCurriculumViewProps {
  semesters: LkamSemesterGroup[];
  sevenRowSummary: LkamSummaryFormulaRow[];
}

export function LkamCurriculumView({ semesters, sevenRowSummary }: LkamCurriculumViewProps) {
  const [selectedSem, setSelectedSem] = useState<number | 'ALL'>('ALL');
  const [ketFilter, setKetFilter] = useState<'ALL' | 'LL' | 'BL'>('ALL');

  const visibleSemesters = useMemo(() => {
    return semesters
      .filter((s) => selectedSem === 'ALL' || s.semester === selectedSem)
      .map((s) => ({
        ...s,
        courses: s.courses.filter((c) => ketFilter === 'ALL' || c.ket === ketFilter),
      }))
      .filter((s) => s.courses.length > 0 || selectedSem === s.semester);
  }, [semesters, selectedSem, ketFilter]);

  return (
    <div className="space-y-5">
      {/* Filter Semester 1-8 & Kelulusan */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSem('ALL')}
            className={`px-3 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer ${
              selectedSem === 'ALL' ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-700'
            }`}
          >
            Semua Semester
          </button>
          {semesters.map((s) => (
            <button
              key={s.semester}
              type="button"
              onClick={() => setSelectedSem(s.semester)}
              className={`px-3 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer ${
                selectedSem === s.semester
                  ? 'bg-[#DC171F] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Sem {s.semester} ({s.courses.length})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              ['ALL', 'Semua'],
              ['LL', 'Lulus (LL)'],
              ['BL', 'Belum Lulus (BL)'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setKetFilter(val)}
              className={`px-3 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer ${
                ketFilter === val
                  ? 'bg-emerald-700 text-white'
                  : 'border border-zinc-300 bg-white text-zinc-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Mata Kuliah per Semester 1-8 */}
      {visibleSemesters.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-3xl p-8 text-center text-xs text-zinc-500">
          Tidak ada mata kuliah kurikulum yang cocok dengan filter ini.
        </div>
      ) : (
        visibleSemesters.map((sem) => (
          <div key={sem.semester} className="bg-white border border-zinc-200 rounded-3xl overflow-hidden">
            <div className="px-5 py-3 bg-[#18181B] text-white font-mono text-xs font-bold uppercase flex flex-wrap items-center justify-between gap-2">
              <span>SEMESTER {sem.semester}</span>
              <span>
                {sem.courses.length} MK • Total {sem.total_sks} SKS • Lulus {sem.sks_lulus} SKS • Mutu{' '}
                {sem.total_mutu.toFixed(2)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#F7F5F0] font-mono uppercase text-[11px] text-zinc-600">
                  <tr>
                    <th className="p-3.5">No</th>
                    <th className="p-3.5">Kode</th>
                    <th className="p-3.5">Nama Mata Kuliah</th>
                    <th className="p-3.5">SKS</th>
                    <th className="p-3.5">Status MK</th>
                    <th className="p-3.5">Nilai</th>
                    <th className="p-3.5">Mutu</th>
                    <th className="p-3.5">Ket</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {sem.courses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-5 text-center text-zinc-500">
                        Belum ada mata kuliah terjadwal pada Semester {sem.semester}.
                      </td>
                    </tr>
                  ) : (
                    sem.courses.map((c, idx) => (
                      <tr key={c.mata_kuliah_id}>
                        <td className="p-3.5 font-mono text-zinc-500">{idx + 1}</td>
                        <td className="p-3.5 font-mono font-bold">
                          {c.kode_mk}{' '}
                          {c.has_double_star && (
                            <span
                              title={`Setara dengan kode lama: ${c.kode_setara_lama ?? '-'}`}
                              className="text-[#DC171F]"
                            >
                              **
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 font-medium">
                          {c.nama_mk}
                          {c.in_progress && (
                            <span className="ml-2 font-mono text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                              Sedang Ditempuh
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 font-mono">{c.sks}</td>
                        <td className="p-3.5 font-mono font-bold text-zinc-700">{c.status_mk}</td>
                        <td className="p-3.5 font-mono">
                          {c.nilai_huruf ? `${c.nilai_huruf} (${c.bobot_mutu?.toFixed(2)})` : '-'}
                        </td>
                        <td className="p-3.5 font-mono">{c.mutu.toFixed(2)}</td>
                        <td className="p-3.5">
                          <span
                            className={`font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              c.ket === 'LL'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {c.ket}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}

      {/* 7-Row Rekapitulasi SKS & IPK ala MyUT f_pk_lkam2023 */}
      {sevenRowSummary.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden">
          <div className="px-5 py-3 bg-[#F7F5F0] border-b border-zinc-200 font-mono text-xs font-bold uppercase text-[#18181B]">
            Rekapitulasi Kemajuan Studi (7 Rumus LKAM)
          </div>
          <div className="divide-y divide-zinc-200 text-xs">
            {sevenRowSummary.map((row) => (
              <div
                key={row.no}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <span className="font-mono text-zinc-500 mr-2">{row.no}.</span>
                  <span className="font-medium text-[#18181B]">{row.label}</span>
                  {row.note && <span className="ml-2 font-mono text-[11px] text-zinc-500">({row.note})</span>}
                </div>
                <span className="font-mono font-bold text-sm text-[#DC171F]">{row.value}</span>
              </div>
            ))}
          </div>
          <div className="px-5 py-3 bg-[#F7F5F0] border-t border-zinc-200 font-mono text-[10px] text-zinc-600 uppercase">
            Legenda: LL = Lulus • BL = Belum Lulus • I = Mata Kuliah Inti • N = Non Inti • PI =
            Pilihan • ** = Kesetaraan Mata Kuliah Lama
          </div>
        </div>
      )}
    </div>
  );
}
