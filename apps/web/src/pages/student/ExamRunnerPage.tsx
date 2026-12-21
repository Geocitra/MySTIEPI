import { SaveExamAnswerSchema } from '@mystiepi/shared';
import { ArrowLeft, CheckCircle2, Clock, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext';
import { studentApi, type ExamAttemptStartResult } from '../../lib/studentApi';
import { formatExamAttemptStatus, formatSoalType } from '../../lib/uiLabels';
import { validateWithSchema } from '../../lib/validation';

function formatCountdown(msLeft: number): string {
  if (msLeft <= 0) return '00:00:00';
  const totalSec = Math.floor(msLeft / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

const startAttemptRequests = new Map<
  string,
  ReturnType<typeof studentApi.startExamAttempt>
>();

export function ExamRunnerPage() {
  const { examId } = useParams<{ examId: string }>();
  const auth = useOptionalAuth();
  const [session, setSession] = useState<ExamAttemptStartResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [msLeft, setMsLeft] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    status: string;
    skorAkhir: string | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pendingTabSwitchesRef = useRef(0);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    if (!examId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    let req = startAttemptRequests.get(examId);
    if (!req) {
      req = studentApi.startExamAttempt(examId).finally(() => {
        startAttemptRequests.delete(examId);
      });
      startAttemptRequests.set(examId, req);
    }

    void req
      .then((res) => {
        if (cancelled) return;
        setSession(res.data);
        const initial: Record<string, string> = {};
        const backupRaw = localStorage.getItem(`mystiepi_exam_${res.data.attempt.id}`);
        const backup = backupRaw ? (JSON.parse(backupRaw) as Record<string, string>) : {};
        for (const q of res.data.questions) {
          initial[q.id] = res.data.attempt.jawabanJson?.[q.id] ?? backup[q.id] ?? '';
        }
        setAnswers(initial);
        setMsLeft(new Date(res.data.attempt.expiresAt).getTime() - Date.now());
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Gagal memulai sesi ujian');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [examId]);

  const handleSubmitExam = useCallback(async () => {
    if (!session || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await studentApi.submitExamAttempt(session.attempt.id);
      localStorage.removeItem(`mystiepi_exam_${session.attempt.id}`);
      setSubmittedResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim jawaban ujian');
    } finally {
      setSubmitting(false);
    }
  }, [session, submitting]);

  useEffect(() => {
    if (!session || submittedResult) return;
    const expiresMs = new Date(session.attempt.expiresAt).getTime();
    const timer = window.setInterval(() => {
      const nextMs = Math.max(0, expiresMs - Date.now());
      setMsLeft(nextMs);
      if (nextMs <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void handleSubmitExam();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, submittedResult, handleSubmitExam]);

  useEffect(() => {
    if (!session || submittedResult) return;
    const onVisibilityChange = () => {
      if (document.hidden) {
        pendingTabSwitchesRef.current += 1;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [session, submittedResult]);

  const handleAnswerChange = async (questionId: string, value: string) => {
    if (!session) return;
    const next = { ...answers, [questionId]: value };
    setAnswers(next);
    localStorage.setItem(`mystiepi_exam_${session.attempt.id}`, JSON.stringify(next));

    const tabDelta = pendingTabSwitchesRef.current;
    const parsed = validateWithSchema(SaveExamAnswerSchema, {
      soal_id: questionId,
      jawaban: value,
      tab_switch_increment: tabDelta,
    });
    if ('message' in parsed) return;

    try {
      await studentApi.saveExamAnswer(session.attempt.id, parsed.data);
      pendingTabSwitchesRef.current = Math.max(0, pendingTabSwitchesRef.current - tabDelta);
    } catch {
      // Tetap tersimpan di localStorage sebagai cadangan
    }
  };

  const backTarget =
    auth?.user?.primary_role === 'mahasiswa' ? '/elearning' : '/dashboard/academy';
  const backLabel =
    auth?.user?.primary_role === 'mahasiswa' ? 'Kembali ke E-Learning' : 'Kembali ke Dashboard';

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to={backTarget}
          className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-zinc-500 hover:text-[#18181B]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {backLabel}
        </Link>

        {session && !submittedResult && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Sisa Waktu: {formatCountdown(msLeft)}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center font-mono text-xs text-zinc-500">
          Menyiapkan lembar ujian...
        </div>
      ) : submittedResult ? (
        <div className="bg-white border border-zinc-200 rounded-3xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <h1 className="font-display font-extrabold text-2xl uppercase">Ujian Selesai Dikirim</h1>
          <p className="text-sm text-zinc-600">
            Status: <strong className="font-mono uppercase">{formatExamAttemptStatus(submittedResult.status)}</strong>
            {submittedResult.skorAkhir !== null
              ? ` • Skor Sementara: ${submittedResult.skorAkhir}`
              : ''}
          </p>
          <Link
            to={backTarget}
            className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase"
          >
            {backLabel}
          </Link>
        </div>
      ) : (
        session && (
          <div className="space-y-5">
            {session.questions.map((q, idx) => (
              <div
                key={q.id}
                className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#DC171F]">
                    SOAL #{idx + 1} ({formatSoalType(q.tipe)})
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">Bobot {q.bobot_poin}</span>
                </div>
                <p className="text-sm font-medium text-[#18181B] leading-relaxed">{q.pertanyaan}</p>

                {q.tipe === 'pg' && q.opsi_json ? (
                  <div className="space-y-2 pt-1">
                    {Object.entries(q.opsi_json).map(([optKey, optVal]) => (
                      <label
                        key={optKey}
                        className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-xs ${
                          answers[q.id] === optKey
                            ? 'bg-[#F7F5F0] border-[#18181B] font-semibold'
                            : 'bg-white border-zinc-200 hover:bg-[#F7F5F0]'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={answers[q.id] === optKey}
                          onChange={() => void handleAnswerChange(q.id, optKey)}
                        />
                        <span className="font-mono font-bold uppercase">{optKey}.</span>
                        <span>{optVal}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={4}
                    value={answers[q.id] ?? ''}
                    onChange={(e) => void handleAnswerChange(q.id, e.target.value)}
                    placeholder="Tuliskan jawaban esai Anda (tersimpan otomatis)..."
                    className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                  />
                )}
              </div>
            ))}

            {confirmSubmit ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-amber-950">
                  Yakin ingin mengumpulkan ujian sekarang? Jawaban tidak dapat diubah setelah dikirim.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmitExam()}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Mengirim...' : 'Ya, Kumpulkan Ujian'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmSubmit(false)}
                    className="px-4 py-2.5 rounded-full border border-zinc-300 bg-white text-zinc-700 font-mono text-xs font-bold uppercase hover:bg-zinc-100 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmSubmit(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Mengirim Ujian...' : 'Selesaikan & Kumpulkan Ujian'}</span>
              </button>
            )}
          </div>
        )
      )}
    </section>
  );
}
