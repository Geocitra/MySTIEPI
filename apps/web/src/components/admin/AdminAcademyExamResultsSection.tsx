import { Award, FileQuestion, Trash2, Users } from 'lucide-react';
import type { AdminBankSoalItem, AdminExamAttemptItem } from '../../lib/adminApi';
import type { SkemaEnrollmentItem } from '../../lib/lecturerApi';
import type { ExamItem } from '../../lib/studentApi';

interface AdminAcademyExamResultsSectionProps {
  exams: ExamItem[];
  bankSoals: AdminBankSoalItem[];
  jumlahSoal: number;
  selectedExamId: string | null;
  examAttempts: AdminExamAttemptItem[];
  enrollments: SkemaEnrollmentItem[];
  essayScores: Record<string, string>;
  essayNotes: Record<string, string>;
  onLoadAttempts: (examId: string) => void;
  onDeleteSoal: (soalId: string) => void;
  onEssayScoreChange: (attemptId: string, value: string) => void;
  onEssayNoteChange: (attemptId: string, value: string) => void;
  onReviewEssay: (attemptId: string, passed: boolean) => void;
  onIssueCert: (attemptId: string) => void;
}

export function AdminAcademyExamResultsSection({
  exams,
  bankSoals,
  jumlahSoal,
  selectedExamId,
  examAttempts,
  enrollments,
  essayScores,
  essayNotes,
  onLoadAttempts,
  onDeleteSoal,
  onEssayScoreChange,
  onEssayNoteChange,
  onReviewEssay,
  onIssueCert,
}: AdminAcademyExamResultsSectionProps) {
  return (
    <>
      {exams.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2 text-xs">
          <h2 className="font-display font-bold text-base uppercase">
            Jadwal Ujian Skema ({exams.length})
          </h2>
          {exams.map((ex) => (
            <div
              key={ex.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F7F5F0]"
            >
              <span className="font-mono text-[11px] text-zinc-700">
                [{ex.jenis.toUpperCase()}] {ex.judul} ({ex.durasiMenit} mnt)
              </span>
              <button
                type="button"
                onClick={() => onLoadAttempts(ex.id)}
                className="px-2.5 py-1 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase cursor-pointer hover:border-[#DC171F]"
              >
                Lihat Attempt
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileQuestion className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-base uppercase">
              Bank Soal Terdaftar ({bankSoals.length} soal)
            </h2>
          </div>
          {bankSoals.length < jumlahSoal && (
            <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
              Minimal {jumlahSoal} soal dibutuhkan untuk ujian baru
            </span>
          )}
        </div>
        {bankSoals.length === 0 ? (
          <p className="text-zinc-500">Belum ada soal pada skema ini.</p>
        ) : (
          <div className="space-y-2">
            {bankSoals.map((soal, idx) => (
              <div
                key={soal.id}
                className="p-3 rounded-xl bg-[#F7F5F0] flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                    #{idx + 1} • {soal.tipe} • Bobot {soal.bobotPoin}
                  </div>
                  <div className="text-zinc-800 font-medium">{soal.pertanyaan}</div>
                  <div className="font-mono text-[10px] text-zinc-500">
                    Kunci/Pedoman: {soal.kunciJawaban}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteSoal(soal.id)}
                  className="p-1.5 rounded-full bg-white border border-zinc-300 text-red-600 hover:border-red-600 cursor-pointer shrink-0"
                  title="Hapus soal"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedExamId && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-base uppercase">
              Attempt Peserta Ujian ({examAttempts.length})
            </h2>
          </div>
          {examAttempts.length === 0 ? (
            <p className="text-zinc-500">Belum ada peserta yang mengerjakan ujian ini.</p>
          ) : (
            <div className="space-y-2">
              {examAttempts.map((att) => (
                <div
                  key={att.id}
                  className="p-3 rounded-xl bg-[#F7F5F0] flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <strong>{att.user.namaLengkap}</strong>{' '}
                    <span className="font-mono text-[10px] text-zinc-500">
                      (Attempt #{att.attemptNo} • {att.status})
                    </span>
                    <div className="font-mono text-[10px] text-zinc-600">
                      Skor: {att.skorAkhir ?? '-'} •{' '}
                      {att.isPassed === true
                        ? 'LULUS / KOMPETEN'
                        : att.isPassed === false
                          ? 'BELUM KOMPETEN'
                          : 'MENUNGGU REVIEW'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      placeholder="Poin Esai"
                      value={essayScores[att.id] ?? ''}
                      onChange={(e) => onEssayScoreChange(att.id, e.target.value)}
                      className="w-24 px-2.5 py-1 rounded-lg bg-white border border-zinc-300 text-[11px]"
                    />
                    <input
                      type="text"
                      placeholder="Catatan..."
                      value={essayNotes[att.id] ?? ''}
                      onChange={(e) => onEssayNoteChange(att.id, e.target.value)}
                      className="w-28 px-2.5 py-1 rounded-lg bg-white border border-zinc-300 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => onReviewEssay(att.id, true)}
                      className="px-2.5 py-1.5 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Kompeten
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewEssay(att.id, false)}
                      className="px-2.5 py-1.5 rounded-full bg-zinc-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Belum Kompeten
                    </button>
                    {att.isPassed === true && (
                      <button
                        type="button"
                        onClick={() => onIssueCert(att.id)}
                        className="px-3 py-1.5 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        Terbitkan Sertifikat
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#18181B]" />
            <h2 className="font-display font-bold text-base uppercase">
              Monitoring Peserta Terdaftar ({enrollments.length})
            </h2>
          </div>
        </div>
        {enrollments.length === 0 ? (
          <p className="text-zinc-500">Belum ada peserta terdaftar pada skema ini.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {enrollments.map((enr) => (
              <div
                key={enr.id}
                className="p-3 rounded-xl bg-[#F7F5F0] flex items-center justify-between gap-2"
              >
                <div>
                  <strong>{enr.user.namaLengkap}</strong>
                  <div className="font-mono text-[10px] text-zinc-500">
                    {enr.user.mahasiswaProfile?.nim ?? enr.user.email}
                  </div>
                </div>
                <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-zinc-300">
                  {enr.status}
                  {enr.trainingAttendance ? ` • ${enr.trainingAttendance.status}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
