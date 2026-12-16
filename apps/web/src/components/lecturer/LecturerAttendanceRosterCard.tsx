import type { PresensiStatus } from '@mystiepi/shared';
import { Download, FileUp, Users } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import type { SesiAttendanceRosterResult } from '../../lib/lecturerApi';

const STATUS_BUTTONS: ReadonlyArray<{ value: PresensiStatus; label: string; activeClass: string }> = [
  { value: 'hadir', label: 'Hadir', activeClass: 'bg-emerald-600 text-white' },
  { value: 'terlambat', label: 'Telat', activeClass: 'bg-amber-600 text-white' },
  { value: 'izin', label: 'Izin', activeClass: 'bg-blue-600 text-white' },
  { value: 'sakit', label: 'Sakit', activeClass: 'bg-violet-600 text-white' },
  { value: 'alpha', label: 'Alpha', activeClass: 'bg-red-600 text-white' },
];

interface LecturerAttendanceRosterCardProps {
  rosterData: SesiAttendanceRosterResult | null;
  loading: boolean;
  bulkUploading: boolean;
  onDownloadCsvTemplate: () => void;
  onUploadCsv: (e: ChangeEvent<HTMLInputElement>) => void;
  onManualStatus: (mahasiswaId: string, status: PresensiStatus, overrideReason?: string) => void;
}

export function LecturerAttendanceRosterCard({
  rosterData,
  loading,
  bulkUploading,
  onDownloadCsvTemplate,
  onUploadCsv,
  onManualStatus,
}: LecturerAttendanceRosterCardProps) {
  const [overrideReason, setOverrideReason] = useState('');
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#18181B]" />
          <h2 className="font-display font-extrabold text-lg uppercase">
            Daftar Hadir Mahasiswa (Manual &amp; Upload CSV)
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadCsvTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-300 bg-[#F7F5F0] hover:bg-zinc-200 font-mono text-[10px] font-bold uppercase text-[#18181B] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Template CSV
          </button>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1D4ED8] hover:bg-blue-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer">
            <FileUp className="w-3.5 h-3.5" />
            {bulkUploading ? 'Memproses...' : 'Upload CSV Absensi'}
            <input
              type="file"
              accept=".csv,text/csv,text/plain"
              className="hidden"
              disabled={bulkUploading}
              onChange={onUploadCsv}
            />
          </label>
          <span className="font-mono text-xs text-zinc-500">
            {rosterData?.roster.length ?? 0} terdaftar
          </span>
        </div>
      </div>

      {rosterData?.stats && (
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="font-mono text-[10px] font-bold uppercase text-emerald-700">Hadir</div>
            <div className="font-display font-extrabold text-xl text-emerald-900">
              {rosterData.stats.hadir_count}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div className="font-mono text-[10px] font-bold uppercase text-amber-700">
              Terlambat
            </div>
            <div className="font-display font-extrabold text-xl text-amber-900">
              {rosterData.stats.terlambat_count}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
            <div className="font-mono text-[10px] font-bold uppercase text-blue-700">
              Izin / Sakit
            </div>
            <div className="font-display font-extrabold text-xl text-blue-900">
              {rosterData.stats.izin_count + rosterData.stats.sakit_count}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-red-50 border border-red-200">
            <div className="font-mono text-[10px] font-bold uppercase text-red-700">Alpha</div>
            <div className="font-display font-extrabold text-xl text-red-900">
              {rosterData.stats.alpha_count}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
            <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
              Belum Absen
            </div>
            <div className="font-display font-extrabold text-xl text-zinc-800">
              {rosterData.stats.belum_absen_count}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#18181B] text-white">
            <div className="font-mono text-[10px] font-bold uppercase text-zinc-400">
              % Sesi Ini
            </div>
            <div className="font-display font-extrabold text-xl">
              {rosterData.stats.attendance_percent}%
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-6 text-center font-mono text-xs text-zinc-500">
          Memuat daftar hadir mahasiswa...
        </div>
      ) : !rosterData || rosterData.roster.length === 0 ? (
        <p className="text-xs text-zinc-500">Belum ada mahasiswa berstatus KRS approved.</p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-zinc-200 bg-[#F7F5F0] px-3.5 py-2.5 text-xs">
            <label
              htmlFor="manual-override-reason"
              className="font-mono text-[10px] font-bold uppercase text-zinc-600 shrink-0"
            >
              Alasan Override Manual:
            </label>
            <input
              id="manual-override-reason"
              type="text"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Mis. Hadir fisik di kelas, HP bermasalah (tercatat di audit log)..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs"
            />
          </div>
          <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 font-mono text-[11px] uppercase text-zinc-500">
                <th className="py-2.5 pr-4">Mahasiswa</th>
                <th className="py-2.5 pr-4">Status Saat Ini</th>
                <th className="py-2.5">Ubah Status Manual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {rosterData.roster.map((row) => {
                const p = row.presensi;
                return (
                  <tr key={row.mahasiswa_id}>
                    <td className="py-3 pr-4">
                      <div className="font-bold text-[#18181B]">{row.nama_lengkap}</div>
                      <div className="font-mono text-[11px] text-zinc-500">NIM {row.nim}</div>
                    </td>
                    <td className="py-3 pr-4">
                      {p ? (
                        <div className="space-y-0.5">
                          <span className="font-mono font-bold uppercase text-[#18181B]">
                            {p.status}
                            {p.status === 'terlambat' ? ` (${p.lateMinutes} mnt)` : ''}
                          </span>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {new Date(p.recordedAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            • {p.sumber}
                          </div>
                          {p.overrideReason && (
                            <div className="font-mono text-[10px] text-amber-700">
                              Catatan: {p.overrideReason}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="font-mono text-[11px] text-zinc-400">Belum Absen</span>
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {STATUS_BUTTONS.map((btn) => (
                          <button
                            key={btn.value}
                            type="button"
                            onClick={() =>
                              onManualStatus(
                                row.mahasiswa_id,
                                btn.value,
                                overrideReason.trim() || undefined
                              )
                            }
                            className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                              p?.status === btn.value
                                ? btn.activeClass
                                : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
                            }`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </div>
      )}
    </div>
  );
}
