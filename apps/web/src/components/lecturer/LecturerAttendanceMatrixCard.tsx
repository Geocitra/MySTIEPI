import { AlertTriangle, CheckCircle2, Download, Grid } from 'lucide-react';
import type { KelasAttendanceMatrixResult } from '../../lib/lecturerApi';

interface LecturerAttendanceMatrixCardProps {
  matrixData: KelasAttendanceMatrixResult;
  selectedSesiId: string;
  onDownloadMatrixCsv: () => void;
}

export function LecturerAttendanceMatrixCard({
  matrixData,
  selectedSesiId,
  onDownloadMatrixCsv,
}: LecturerAttendanceMatrixCardProps) {
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-lg uppercase">
              Matriks Rekap Kehadiran 1 Kelas ({matrixData.class_summary.total_sesi} Sesi)
            </h2>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Rata-rata berjalan (
            {matrixData.class_summary.running_sesi ?? matrixData.class_summary.total_sesi}/
            {matrixData.class_summary.total_sesi} sesi terbuka):{' '}
            <strong className="text-[#18181B]">
              {matrixData.class_summary.avg_attendance_percent}%
            </strong>{' '}
            • Syarat minimal UAS: <strong>{matrixData.min_attendance_percent}%</strong> • Di bawah
            batas:{' '}
            <strong
              className={
                matrixData.class_summary.below_threshold_count > 0
                  ? 'text-red-600'
                  : 'text-emerald-700'
              }
            >
              {matrixData.class_summary.below_threshold_count} mahasiswa
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadMatrixCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-zinc-300 bg-[#F7F5F0] hover:bg-zinc-200 font-mono text-[10px] font-bold uppercase text-[#18181B] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Ekspor Rekap Kelas CSV
        </button>
      </div>

      {matrixData.students.length === 0 ? (
        <p className="text-xs text-zinc-500">Belum ada peserta kelas aktif.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 font-mono text-[10px] uppercase text-zinc-500">
                <th className="py-2.5 px-3">Mahasiswa</th>
                {matrixData.sessions.map((s) => (
                  <th
                    key={s.id}
                    title={s.judul}
                    className={`py-2.5 px-2 text-center ${
                      s.id === selectedSesiId ? 'bg-blue-50 text-[#1D4ED8] font-bold' : ''
                    }`}
                  >
                    P{s.pertemuan_ke}
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right">H / T / I / A</th>
                <th className="py-2.5 px-3 text-right">Berjalan / Sem</th>
                <th className="py-2.5 px-3 text-right">Kelayakan UAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {matrixData.students.map((st) => (
                <tr key={st.mahasiswa_id} className="hover:bg-zinc-50/70">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="font-bold text-[#18181B]">{st.nama_lengkap}</div>
                    <div className="font-mono text-[10px] text-zinc-500">NIM {st.nim}</div>
                  </td>
                  {matrixData.sessions.map((s) => {
                    const val = st.by_sesi[s.id];
                    const badge =
                      val === 'hadir'
                        ? { code: 'H', cls: 'bg-emerald-100 text-emerald-800' }
                        : val === 'terlambat'
                          ? { code: 'T', cls: 'bg-amber-100 text-amber-800' }
                          : val === 'izin'
                            ? { code: 'I', cls: 'bg-blue-100 text-blue-800' }
                            : val === 'sakit'
                              ? { code: 'S', cls: 'bg-violet-100 text-violet-800' }
                              : val === 'alpha'
                                ? { code: 'A', cls: 'bg-red-100 text-red-800' }
                                : { code: '-', cls: 'bg-zinc-100 text-zinc-400' };
                    return (
                      <td key={s.id} className="py-2.5 px-1.5 text-center">
                        <span
                          title={val ?? 'Belum absen'}
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-mono text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.code}
                        </span>
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-3 text-right font-mono text-[11px] whitespace-nowrap text-zinc-600">
                    {st.hadir_count} / {st.terlambat_count} / {st.izin_sakit_count} /{' '}
                    {st.alpha_count}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap">
                    <span>{st.running_attendance_percent ?? st.attendance_percent}%</span>
                    {st.running_attendance_percent !== undefined &&
                      st.running_attendance_percent !== st.attendance_percent && (
                        <span className="block text-[10px] font-normal text-zinc-500">
                          Sem: {st.attendance_percent}%
                        </span>
                      )}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    {st.eligible_uas ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Layak UAS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 font-mono text-[10px] font-bold">
                        <AlertTriangle className="w-3 h-3" /> &lt;{matrixData.min_attendance_percent}%
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
