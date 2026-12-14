import { CheckCircle2, UserPlus, X, XCircle } from 'lucide-react';
import type { FormEvent } from 'react';
import type { AdminUserItem } from '../../lib/adminApi';
import type { ClassEnrollmentItem } from '../../lib/lecturerApi';
import type { KelasKuliahItem } from '../../lib/studentApi';

interface AdminKelasRosterModalProps {
  rosterKelas: KelasKuliahItem;
  selectedStudentId: string;
  onSelectStudentId: (id: string) => void;
  availableStudents: AdminUserItem[];
  rosterLoading: boolean;
  enrollments: ClassEnrollmentItem[];
  onClose: () => void;
  onAddStudent: (e: FormEvent) => void;
  onToggleStatus: (enrollmentId: string, status: 'approved' | 'dropped') => void;
}

export function AdminKelasRosterModal({
  rosterKelas,
  selectedStudentId,
  onSelectStudentId,
  availableStudents,
  rosterLoading,
  enrollments,
  onClose,
  onAddStudent,
  onToggleStatus,
}: AdminKelasRosterModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-xl text-xs max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base uppercase">
              Peserta {rosterKelas.mataKuliah.namaMk} (Kelas {rosterKelas.namaKelas})
            </h3>
            <p className="text-zinc-500">
              Tambahkan mahasiswa secara langsung atau kelola status persetujuan KRS.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onAddStudent} className="flex flex-wrap gap-2">
          <select
            required
            value={selectedStudentId}
            onChange={(e) => onSelectStudentId(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          >
            <option value="">-- Pilih Mahasiswa untuk Ditempatkan --</option>
            {availableStudents.map((s) => (
              <option key={s.id} value={s.mahasiswaProfile!.id}>
                {s.namaLengkap} ({s.mahasiswaProfile!.nim})
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono font-bold uppercase cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" /> Tambah
          </button>
        </form>

        {rosterLoading ? (
          <p className="text-zinc-500 font-mono">Memuat peserta...</p>
        ) : enrollments.length === 0 ? (
          <p className="text-zinc-500">Belum ada mahasiswa di kelas ini.</p>
        ) : (
          <div className="divide-y divide-zinc-200 border-y border-zinc-200">
            {enrollments.map((enr) => (
              <div key={enr.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">{enr.mahasiswa.user.namaLengkap}</div>
                  <div className="font-mono text-[10px] text-zinc-500">
                    NIM {enr.mahasiswa.nim} • Status: {enr.status.toUpperCase()}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {enr.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => onToggleStatus(enr.id, 'approved')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Setujui
                    </button>
                  )}
                  {enr.status !== 'dropped' && (
                    <button
                      type="button"
                      onClick={() => onToggleStatus(enr.id, 'dropped')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <XCircle className="w-3 h-3" /> Keluarkan
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
