import { GradeAssessorAttemptSchema } from '@mystiepi/shared';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  adminApi,
  type AdminBankSoalItem,
  type AdminExamAttemptItem,
} from '../../lib/adminApi';
import type { ExamItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminPmbCbtExamsListProps {
  bankSoals: AdminBankSoalItem[];
  exams: ExamItem[];
  onDeleteSoal: (soalId: string) => void;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminPmbCbtExamsList({
  bankSoals,
  exams,
  onDeleteSoal,
  onError,
  onNotice,
}: AdminPmbCbtExamsListProps) {
  const [cbtAttempts, setCbtAttempts] = useState<Record<string, AdminExamAttemptItem[]>>({});
  const [essayScores, setEssayScores] = useState<Record<string, string>>({});
  const [essayNotes, setEssayNotes] = useState<Record<string, string>>({});

  const loadCbtAttempts = async (examId: string) => {
    try {
      const res = await adminApi.listExamAttempts(examId);
      setCbtAttempts((prev) => ({ ...prev, [examId]: res.data }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar peserta CBT');
    }
  };

  const handleGradePmbEssay = async (examId: string, attemptId: string) => {
    const parsed = validateWithSchema(GradeAssessorAttemptSchema, {
      manual_score_points: Number(essayScores[attemptId] ?? 0),
      ...(essayNotes[attemptId]?.trim() ? { catatan_asesor: essayNotes[attemptId].trim() } : {}),
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.reviewExamAttempt(attemptId, parsed.data);
      onNotice('Nilai esai CBT PMB berhasil disimpan.');
      await loadCbtAttempts(examId);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan nilai esai CBT');
    }
  };

  return (
    <>
      {bankSoals.length > 0 && (
        <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
          {bankSoals.map((s, idx) => (
            <div
              key={s.id}
              className="p-2.5 rounded-xl bg-[#F7F5F0] flex items-center justify-between gap-2"
            >
              <div className="min-w-0 truncate">
                <span className="font-mono font-bold text-[#DC171F] mr-1.5">
                  #{idx + 1} ({s.tipe})
                </span>
                <span>{s.pertanyaan}</span>
              </div>
              <button
                type="button"
                onClick={() => onDeleteSoal(s.id)}
                aria-label={`Hapus soal PMB ${idx + 1}`}
                className="p-1 rounded-full bg-white border border-zinc-300 text-red-600 hover:border-red-600 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {exams.length > 0 && (
        <div className="pt-2 border-t border-zinc-200 space-y-1.5">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
            Ujian CBT Seleksi Terjadwal
          </div>
          {exams.map((ex) => (
            <div
              key={ex.id}
              className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[#18181B]">{ex.judul}</span>
                  <span className="font-mono text-[10px] text-zinc-500 ml-2">
                    {new Date(ex.windowStart).toLocaleString('id-ID')} –{' '}
                    {new Date(ex.windowEnd).toLocaleString('id-ID')} • {ex.durasiMenit} mnt
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadCbtAttempts(ex.id)}
                    className="px-2.5 py-1 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase cursor-pointer hover:border-[#18181B]"
                  >
                    Nilai Esai / Peserta
                  </button>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-red-50 text-[#DC171F] font-bold">
                    {ex.jenis}
                  </span>
                </div>
              </div>
              {(cbtAttempts[ex.id] ?? []).length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-zinc-200">
                  {(cbtAttempts[ex.id] ?? []).map((att) => (
                    <div
                      key={att.id}
                      className="p-2 rounded-lg bg-white border border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                    >
                      <div>
                        <div className="font-bold">
                          {att.user?.namaLengkap ?? att.user?.email ?? att.id}
                        </div>
                        <div className="font-mono text-[10px] text-zinc-500">
                          Status: {att.status} • Skor: {att.skorAkhir ?? '-'}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          placeholder="Poin Esai"
                          value={essayScores[att.id] ?? ''}
                          onChange={(e) =>
                            setEssayScores((p) => ({ ...p, [att.id]: e.target.value }))
                          }
                          className="w-24 px-2 py-1 rounded border border-zinc-300 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Catatan..."
                          value={essayNotes[att.id] ?? ''}
                          onChange={(e) =>
                            setEssayNotes((p) => ({ ...p, [att.id]: e.target.value }))
                          }
                          className="w-32 px-2 py-1 rounded border border-zinc-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => void handleGradePmbEssay(ex.id, att.id)}
                          className="px-2.5 py-1 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                        >
                          Simpan Nilai
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
