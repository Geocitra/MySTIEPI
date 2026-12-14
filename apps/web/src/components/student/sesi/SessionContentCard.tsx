import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  Lock,
  MessageSquare,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { studentApi, type SesiKuliahItem } from '../../../lib/studentApi';

interface SessionContentCardProps {
  kelasId: string;
  sesi: SesiKuliahItem;
  accessedSet: Set<string>;
  repliedSet: Set<string>;
  submittedSet: Set<string>;
  attemptedExamSet: Set<string>;
  onOpenMaterial: (bahanId: string, fileUrl: string, judul: string) => Promise<void>;
  onOpenForum: (discussionId: string) => void;
  onOpenTugas: () => void;
  onOpenUjian: () => void;
  onRefreshClassData: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function SessionContentCard({
  kelasId,
  sesi,
  accessedSet,
  repliedSet,
  submittedSet,
  attemptedExamSet,
  onOpenMaterial,
  onOpenForum,
  onOpenTugas,
  onOpenUjian,
  onRefreshClassData,
  onError,
  onNotice,
}: SessionContentCardProps) {
  const gate = sesi.student_progress?.gate_status;
  const materialsLocked = gate ? !gate.materials_unlocked : false;
  const forumLockedByGate = gate ? !gate.forum_unlocked : false;
  const feedbackSubmitted = Boolean(sesi.student_progress?.tutor_feedback_submitted);

  const [ratingPenguasaan, setRatingPenguasaan] = useState(5);
  const [ratingRespon, setRatingRespon] = useState(5);
  const [ratingKeaktifan, setRatingKeaktifan] = useState(5);
  const [komentar, setKomentar] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const handleFeedbackSubmit = async () => {
    setSubmittingFeedback(true);
    onError(null);
    onNotice(null);
    try {
      await studentApi.submitTutorFeedback(kelasId, {
        rating_penguasaan: ratingPenguasaan,
        rating_respon: ratingRespon,
        rating_keaktifan: ratingKeaktifan,
        komentar: komentar.trim() || undefined,
      });
      onNotice('Terima kasih! Evaluasi Tutor anonim pada Sesi 7 berhasil disimpan.');
      await onRefreshClassData();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengirim evaluasi tutor');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Step 2: Materi Inisiasi */}
        <div className="p-3.5 rounded-xl bg-[#F7F5F0] space-y-2">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500 flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#DC171F]" />
              2. Materi Inisiasi ({sesi.bahanAjars?.length ?? 0})
            </span>
            {materialsLocked && (
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Lock className="w-3 h-3" /> Terkunci
              </span>
            )}
          </div>
          {!sesi.bahanAjars || sesi.bahanAjars.length === 0 ? (
            <p className="text-zinc-500 text-[11px]">Belum ada modul khusus pada sesi ini.</p>
          ) : (
            <div className="space-y-1.5">
              {sesi.bahanAjars.map((b) => {
                const isRead = accessedSet.has(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={materialsLocked}
                    onClick={() => void onOpenMaterial(b.id, b.fileUrl, b.judul)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-zinc-200 hover:border-[#DC171F] disabled:opacity-60 disabled:cursor-not-allowed text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium truncate">
                      {materialsLocked ? (
                        <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-[#DC171F] shrink-0" />
                      )}
                      <span className="truncate">{b.judul}</span>
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold uppercase shrink-0 ${
                        materialsLocked
                          ? 'text-zinc-400'
                          : isRead
                            ? 'text-emerald-700'
                            : 'text-zinc-500'
                      }`}
                    >
                      {materialsLocked ? 'Terkunci' : isRead ? 'Sudah Dibaca ✓' : 'Buka'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 3: Forum Diskusi Sesi */}
        <div className="p-3.5 rounded-xl bg-[#F7F5F0] space-y-2">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500 flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
              3. Forum Diskusi Sesi ({sesi.discussions?.length ?? 0})
            </span>
            {forumLockedByGate && (
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Lock className="w-3 h-3" /> Terkunci
              </span>
            )}
          </div>
          {!sesi.discussions || sesi.discussions.length === 0 ? (
            <p className="text-zinc-500 text-[11px]">
              Tidak ada forum diskusi terpisah pada sesi ini.
            </p>
          ) : (
            <div className="space-y-1.5">
              {sesi.discussions.map((d) => {
                const replied = repliedSet.has(d.id);
                const deadlinePassed = Boolean(d.lockAt && new Date(d.lockAt).getTime() < Date.now());
                return (
                  <button
                    key={d.id}
                    type="button"
                    disabled={forumLockedByGate}
                    onClick={() => onOpenForum(d.id)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-zinc-200 hover:border-blue-600 disabled:opacity-60 disabled:cursor-not-allowed text-left cursor-pointer"
                  >
                    <span className="font-medium truncate">
                      {d.nama}
                      {d.lockAt && (
                        <span className="block font-mono text-[10px] text-zinc-400">
                          {deadlinePassed ? 'Terkunci' : 'Tenggat'}:{' '}
                          {new Date(d.lockAt).toLocaleString('id-ID')}
                        </span>
                      )}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold uppercase shrink-0 ${
                        forumLockedByGate
                          ? 'text-zinc-400'
                          : replied
                            ? 'text-emerald-700'
                            : deadlinePassed
                              ? 'text-red-600'
                              : 'text-blue-700'
                      }`}
                    >
                      {forumLockedByGate
                        ? 'Terkunci'
                        : replied
                          ? 'Sudah Diskusi ✓'
                          : deadlinePassed
                            ? 'Ditutup'
                            : 'Ikut Diskusi →'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 4: Tugas Tutorial */}
        {sesi.tugasList && sesi.tugasList.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
            <div className="font-mono text-[10px] font-bold uppercase text-amber-800 flex items-center gap-1.5">
              <ClipboardList className="w-3.5 h-3.5" />
              4. Tugas Tutorial ({sesi.tugasList.length})
            </div>
            <div className="space-y-1.5">
              {sesi.tugasList.map((t) => {
                const submitted = submittedSet.has(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={onOpenTugas}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-amber-200 hover:border-amber-500 text-left cursor-pointer"
                  >
                    <span className="font-medium truncate">{t.judul}</span>
                    <span
                      className={`font-mono text-[10px] font-bold uppercase shrink-0 ${
                        submitted ? 'text-emerald-700' : 'text-amber-800'
                      }`}
                    >
                      {submitted ? 'Terkumpul ✓' : 'Buka Tugas →'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 5: Latihan Formatif / Quiz Sesi */}
        {sesi.exams && sesi.exams.length > 0 && (
          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
            <div className="font-mono text-[10px] font-bold uppercase text-blue-800 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              5. Latihan Formatif / Kuis (Bobot 0% — Mandiri)
            </div>
            <div className="space-y-1.5">
              {sesi.exams.map((ex) => {
                const attempted = attemptedExamSet.has(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={onOpenUjian}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-blue-200 hover:border-blue-500 text-left cursor-pointer"
                  >
                    <span className="font-medium truncate">
                      {ex.judul} ({ex.durasiMenit} mnt)
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold uppercase shrink-0 ${
                        attempted ? 'text-emerald-700' : 'text-blue-700'
                      }`}
                    >
                      {attempted ? 'Selesai ✓' : 'Kerjakan →'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Step 6 (Khusus Sesi 7): Angket Evaluasi Tutor Anonim ala UT */}
      {sesi.pertemuanKe === 7 && (
        <div className="rounded-2xl border border-zinc-200 bg-[#F7F5F0] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#18181B]">
              <Star className="w-3.5 h-3.5 text-amber-600" /> Angket Evaluasi Tutor Tuton (Anonim)
            </div>
            <span className="font-mono text-[10px] text-zinc-500">
              Identitas tidak disimpan bersama jawaban
            </span>
          </div>

          {feedbackSubmitted ? (
            <div className="inline-flex items-center gap-1.5 text-emerald-700 font-mono text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" /> Anda telah berpartisipasi mengisi Evaluasi Tutor
              kelas ini.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    ['Penguasaan Materi', ratingPenguasaan, setRatingPenguasaan],
                    ['Kecepatan Respon', ratingRespon, setRatingRespon],
                    ['Keaktifan Membimbing', ratingKeaktifan, setRatingKeaktifan],
                  ] as const
                ).map(([label, val, setter]) => (
                  <label key={label} className="block space-y-1">
                    <span className="font-mono text-[10px] font-bold uppercase text-zinc-600">
                      {label} (1–5)
                    </span>
                    <select
                      aria-label={label}
                      value={val}
                      onChange={(e) => setter(Number(e.target.value))}
                      className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} — {n === 5 ? 'Sangat Baik' : n === 4 ? 'Baik' : n === 3 ? 'Cukup' : 'Perlu Perbaikan'}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <textarea
                rows={2}
                value={komentar}
                onChange={(e) => setKomentar(e.target.value)}
                placeholder="Saran & masukan anonim untuk tutor (opsional)..."
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs"
              />
              <button
                type="button"
                disabled={submittingFeedback}
                onClick={() => void handleFeedbackSubmit()}
                className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-[11px] font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
              >
                {submittingFeedback ? 'Mengirim...' : 'Kirim Evaluasi Tutor Anonim'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
