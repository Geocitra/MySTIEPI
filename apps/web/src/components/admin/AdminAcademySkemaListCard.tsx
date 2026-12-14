import type { SkemaAssignmentRole } from '@mystiepi/shared';
import { Award, Edit3, MapPin, UserPlus } from 'lucide-react';
import type { FormEvent } from 'react';
import type { AdminSkemaItem, AdminUserItem } from '../../lib/adminApi';

interface AdminAcademySkemaListCardProps {
  skemas: AdminSkemaItem[];
  assessorsList: AdminUserItem[];
  assigningSkemaId: string | null;
  onToggleAssignSkema: (skemaId: string) => void;
  selectedAssessorUserId: string;
  onChangeSelectedAssessorUserId: (userId: string) => void;
  assignmentRole: SkemaAssignmentRole;
  onChangeAssignmentRole: (role: SkemaAssignmentRole) => void;
  onStartEditSkema: (skema: AdminSkemaItem) => void;
  onTogglePublish: (skema: AdminSkemaItem) => void;
  onAssignAssessor: (e: FormEvent, skemaId: string) => void;
  onRemoveAssessor: (skemaId: string, userId: string) => void;
}

export function AdminAcademySkemaListCard({
  skemas,
  assessorsList,
  assigningSkemaId,
  onToggleAssignSkema,
  selectedAssessorUserId,
  onChangeSelectedAssessorUserId,
  assignmentRole,
  onChangeAssignmentRole,
  onStartEditSkema,
  onTogglePublish,
  onAssignAssessor,
  onRemoveAssessor,
}: AdminAcademySkemaListCardProps) {
  return (
    <div className="lg:col-span-7 space-y-4">
      <div className="flex items-center gap-2">
        <Award className="w-4 h-4 text-[#DC171F]" />
        <h2 className="font-display font-bold text-lg uppercase">
          Daftar Skema Pelatihan &amp; LSP
        </h2>
      </div>

      <div className="space-y-3">
        {skemas.map((s) => (
          <div
            key={s.id}
            className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-3 text-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap gap-1.5 font-mono text-[10px] font-bold uppercase">
                  <span className="px-2 py-0.5 rounded-full bg-[#F7F5F0]">{s.kodeSkema}</span>
                  <span className="px-2 py-0.5 rounded-full bg-red-50 text-[#DC171F]">
                    {s.programKind}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-zinc-100">{s.deliveryMode}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                    {s.targetAudience}
                  </span>
                </div>
                <div className="font-display font-bold text-sm">{s.namaSkema}</div>
                {s.lokasiOffline && (
                  <div className="text-zinc-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {s.lokasiOffline}
                  </div>
                )}
                <div className="font-mono text-[11px] text-zinc-500">
                  Peserta: {s._count?.enrollments ?? 0} • Soal: {s._count?.bankSoals ?? 0} • Ujian:{' '}
                  {s._count?.exams ?? 0} • Sertifikat: {s._count?.certificates ?? 0}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onStartEditSkema(s)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F7F5F0] border border-zinc-300 font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => onToggleAssignSkema(s.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 text-[#DC171F] font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" /> Asesor ({s.assessors?.length ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePublish(s)}
                  className={`px-3.5 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer ${
                    s.isPublished
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-zinc-200 text-zinc-700'
                  }`}
                >
                  {s.isPublished ? 'Published' : 'Draft'}
                </button>
              </div>
            </div>

            {s.assessors && s.assessors.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-100">
                {s.assessors.map((a) => (
                  <span
                    key={a.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F7F5F0] border border-zinc-200 font-mono text-[10px]"
                  >
                    [{a.assignmentRole}] {a.user.namaLengkap}
                    <button
                      type="button"
                      onClick={() => onRemoveAssessor(s.id, a.userId)}
                      className="text-red-600 font-bold cursor-pointer"
                      title="Hapus penugasan"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {assigningSkemaId === s.id && (
              <form
                onSubmit={(e) => onAssignAssessor(e, s.id)}
                className="pt-2 border-t border-zinc-200 flex flex-col sm:flex-row gap-2"
              >
                <select
                  required
                  value={selectedAssessorUserId}
                  onChange={(e) => onChangeSelectedAssessorUserId(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                >
                  <option value="">-- Pilih Instruktur / Asesor --</option>
                  {assessorsList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.namaLengkap} ({u.email})
                    </option>
                  ))}
                </select>
                <select
                  value={assignmentRole}
                  onChange={(e) => onChangeAssignmentRole(e.target.value as SkemaAssignmentRole)}
                  className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                >
                  <option value="ASESOR">ASESOR LSP</option>
                  <option value="INSTRUKTUR">INSTRUKTUR</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-[#DC171F] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  Tugaskan
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
