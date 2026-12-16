import { GradeAssessorAttemptSchema } from '@mystiepi/shared';
import { Award, Eye } from 'lucide-react';
import { useState } from 'react';
import {
  lecturerApi,
  type ExamAttemptAdminItem,
  type ExamAttemptReviewDetail,
} from '../../lib/lecturerApi';
import type { ExamItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

interface AssessorLspReviewTabProps {
  exams: ExamItem[];
  selectedExamId: string;
  onSelectExamId: (examId: string) => void;
  attempts: ExamAttemptAdminItem[];
  onRefreshAttempts: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AssessorLspReviewTab({
  exams,
  selectedExamId,
  onSelectExamId,
  attempts,
  onRefreshAttempts,
  onError,
  onNotice,
}: AssessorLspReviewTabProps) {
  const [reviewScore, setReviewScore] = useState<Record<string, string>>({});
  const [reviewNote, setReviewNote] = useState<Record<string, string>>({});
  const [detail, setDetail] = useState<ExamAttemptReviewDetail | null>(null);
  const [busyAttemptId, setBusyAttemptId] = useState<string | null>(null);

  const handleOpenDetail = async (attemptId: string) => {
    onError(null);
    try {
      const res = await lecturerApi.getExamAttemptReviewDetail(attemptId);
      setDetail(res.data);
      const defaultManual = res.data.scoring_summary.has_manual_questions
        ? String(res.data.scoring_summary.manual_points_pool)
        : '0';
      setReviewScore((p) => ({ ...p, [attemptId]: p[attemptId] ?? defaultManual }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat lembar jawaban peserta');
    }
  };

  const handleReviewAttempt = async (attemptId: string, isCompetent: boolean) => {
    const customNote = reviewNote[attemptId]?.trim();
    const parsed = validateWithSchema(GradeAssessorAttemptSchema, {
      manual_score_points: Number(reviewScore[attemptId] ?? (isCompetent ? '85' : '0')),
      is_competent: isCompetent,
      catatan_asesor:
        customNote ||
        (isCompetent
          ? 'Kompeten (K) berdasarkan review asesor LSP'
          : 'Belum Kompeten (BK), silakan ulangi asesmen'),
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    setBusyAttemptId(attemptId);
    try {
      await lecturerApi.reviewAssessorAttempt(attemptId, parsed.data);
      onNotice('Hasil review asesor berhasil disimpan.');
      await onRefreshAttempts();
      if (detail?.attempt.id === attemptId) {
        const refreshed = await lecturerApi.getExamAttemptReviewDetail(attemptId);
        setDetail(refreshed.data);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan review asesor');
    } finally {
      setBusyAttemptId(null);
    }
  };

  const handleIssueLspCert = async (attemptId: string) => {
    onError(null);
    onNotice(null);
    setBusyAttemptId(attemptId);
    try {
      const res = await lecturerApi.issueCertificate(attemptId);
      onNotice(`Sertifikat LSP diterbitkan: ${res.data.nomorSertifikat}`);
      await onRefreshAttempts();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menerbitkan sertifikat');
    } finally {
      setBusyAttemptId(null);
    }
  };

  return (
    <div className="space-y-4">
      <select
        value={selectedExamId}
        onChange={(e) => {
          setDetail(null);
          onSelectExamId(e.target.value);
        }}
        className="w-full max-w-xl px-4 py-3 rounded-xl bg-white border border-zinc-300 text-xs font-bold"
      >
        <option value="">-- Pilih Sesi Ujian Sertifikasi --</option>
        {exams.map((ex) => (
          <option key={ex.id} value={ex.id}>
            {ex.judul} ({ex.jenis})
          </option>
        ))}
      </select>

      <div className="space-y-3">
        {attempts.map((a) => (
          <div
            key={a.id}
            className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-sm">{a.user.namaLengkap}</strong>
                <span className="font-mono text-[10px] text-zinc-500">
                  ({a.user.mahasiswaProfile?.nim ?? a.user.email}) • Attempt #{a.attemptNo}
                </span>
                {a.certificate && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                    {a.certificate.nomorSertifikat}
                  </span>
                )}
              </div>
              <div className="font-mono text-[11px] text-zinc-500">
                Status: {a.status} • Skor: {a.skorAkhir ?? '-'} •{' '}
                {a.isPassed === true
                  ? 'KOMPETEN (K)'
                  : a.isPassed === false
                    ? 'BELUM KOMPETEN (BK)'
                    : 'MENUNGGU REVIEW'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleOpenDetail(a.id)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#F7F5F0] border border-zinc-300 font-mono font-bold uppercase hover:border-[#DC171F] cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Periksa Jawaban
              </button>
              <input
                type="number"
                min={0}
                max={1000}
                placeholder="Poin manual"
                value={reviewScore[a.id] ?? '0'}
                onChange={(e) => setReviewScore((p) => ({ ...p, [a.id]: e.target.value }))}
                className="w-24 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
              />
              <input
                type="text"
                placeholder="Catatan asesor..."
                value={reviewNote[a.id] ?? ''}
                onChange={(e) => setReviewNote((p) => ({ ...p, [a.id]: e.target.value }))}
                className="px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
              />
              <button
                type="button"
                disabled={busyAttemptId === a.id}
                onClick={() => void handleReviewAttempt(a.id, true)}
                className="px-3.5 py-2 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer disabled:opacity-50"
              >
                {busyAttemptId === a.id ? 'Menyimpan...' : 'Kompeten (K)'}
              </button>
              <button
                type="button"
                disabled={busyAttemptId === a.id}
                onClick={() => void handleReviewAttempt(a.id, false)}
                className="px-3.5 py-2 rounded-full bg-red-50 text-red-700 border border-red-200 font-mono font-bold uppercase hover:bg-red-100 cursor-pointer disabled:opacity-50"
              >
                Belum Kompeten (BK)
              </button>
              {a.status === 'graded' && a.isPassed && !a.certificate && (
                <button
                  type="button"
                  disabled={busyAttemptId === a.id}
                  onClick={() => void handleIssueLspCert(a.id)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#DC171F] text-white font-mono font-bold uppercase cursor-pointer disabled:opacity-50"
                >
                  <Award className="w-3.5 h-3.5" /> Terbitkan Sertifikat
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {detail && (
        <div className="bg-white border-2 border-[#DC171F] rounded-2xl p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
            <div>
              <h3 className="font-display font-bold text-base uppercase">
                Lembar Jawaban: {detail.attempt.user.namaLengkap}
              </h3>
              <p className="font-mono text-[11px] text-zinc-600">
                Poin PG: {detail.scoring_summary.earned_pg_points} • Pool Poin Manual (Esai/Studi
                Kasus): {detail.scoring_summary.manual_points_pool} • Total Bobot Ujian:{' '}
                {detail.scoring_summary.total_points} • Tab Switch:{' '}
                {detail.attempt.tabSwitchCount}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDetail(null)}
              className="px-3 py-1 rounded-full bg-[#F7F5F0] font-mono text-[10px] font-bold uppercase cursor-pointer"
            >
              Tutup
            </button>
          </div>

          <div className="space-y-3">
            {detail.items.map((item, idx) => (
              <div key={item.soal_id} className="p-4 rounded-xl bg-[#F7F5F0] space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                  <span>
                    Soal #{idx + 1} • {item.tipe}
                  </span>
                  <span>Bobot Maks: {item.bobot_poin} poin</span>
                </div>
                <div className="font-semibold text-zinc-900">{item.pertanyaan}</div>
                <div className="bg-white rounded-lg p-3 border border-zinc-200">
                  <span className="font-mono text-[10px] font-bold uppercase text-zinc-500 block mb-1">
                    Jawaban Asesi:
                  </span>
                  <div className="whitespace-pre-wrap text-zinc-800">
                    {item.jawaban_peserta || '(Tidak dijawab)'}
                  </div>
                </div>
                <div className="font-mono text-[10px] text-emerald-800">
                  Kunci / Pedoman Rubrik: {item.kunci_jawaban}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
