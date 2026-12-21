import { GradeAssessorAttemptSchema } from '@mystiepi/shared';
import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { lecturerApi, type ExamAttemptAdminItem, type LecturerBankSoalItem } from '../../lib/lecturerApi';
import type { ExamItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { LecturerCreateExamModal, LecturerCreateSoalModal } from './LecturerExamModals';
import { LecturerExamResultsSection } from './LecturerExamResultsSection';

interface LecturerExamTabProps {
  kelasId: string;
  mataKuliahId: string;
  mode?: 'ujian' | 'bank_soal';
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function LecturerExamTab({
  kelasId,
  mataKuliahId,
  mode,
  onError,
  onNotice,
}: LecturerExamTabProps) {
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [bankSoals, setBankSoals] = useState<LecturerBankSoalItem[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [attempts, setAttempts] = useState<ExamAttemptAdminItem[]>([]);
  const [scoreInputs, setScoreInputs] = useState<Record<string, { score: string; note: string }>>(
    {}
  );
  const [subTab, setSubTab] = useState<'ujian' | 'bank_soal'>(mode ?? 'ujian');
  const activeTab = mode ?? subTab;
  const [soalModalOpen, setSoalModalOpen] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null);
  const [busyDeleteSoalId, setBusyDeleteSoalId] = useState<string | null>(null);

  const loadExams = useCallback(async () => {
    try {
      const [res, soalRes] = await Promise.all([
        lecturerApi.listExamsByKelas(kelasId),
        mataKuliahId
          ? lecturerApi.listBankSoalsByMk(mataKuliahId)
          : Promise.resolve({ data: [] as LecturerBankSoalItem[] }),
      ]);
      setExams(res.data);
      setBankSoals(soalRes.data);
      if (res.data.length > 0 && !selectedExamId) {
        setSelectedExamId(res.data[0].id);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar ujian kelas');
    }
  }, [kelasId, mataKuliahId, selectedExamId, onError]);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  useEffect(() => {
    if (!selectedExamId) {
      setAttempts([]);
      return;
    }
    void lecturerApi
      .listExamAttempts(selectedExamId)
      .then((res) => setAttempts(res.data))
      .catch((err) => {
        setAttempts([]);
        onError(err instanceof Error ? err.message : 'Gagal memuat daftar peserta ujian');
      });
  }, [selectedExamId, onError]);

  const handleDeleteSoal = async (soalId: string) => {
    onError(null);
    onNotice(null);
    setBusyDeleteSoalId(soalId);
    try {
      const res = await lecturerApi.deleteBankSoal(soalId);
      onNotice(
        res.data.archived
          ? 'Soal sudah terpakai di riwayat ujian sehingga diarsipkan (soft-archive) dari bank soal aktif.'
          : 'Soal berhasil dihapus permanen dari Bank Soal.'
      );
      await loadExams();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus soal');
    } finally {
      setBusyDeleteSoalId(null);
    }
  };

  const handleReviewAttempt = async (attemptId: string) => {
    const cur = scoreInputs[attemptId] ?? { score: '0', note: '' };
    const parsed = validateWithSchema(GradeAssessorAttemptSchema, {
      manual_score_points: Number(cur.score),
      catatan_asesor: cur.note || undefined,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    setBusyReviewId(attemptId);
    try {
      await lecturerApi.reviewAssessorAttempt(attemptId, parsed.data);
      onNotice('Skor koreksi esai/ujian berhasil disimpan.');
      const res = await lecturerApi.listExamAttempts(selectedExamId);
      setAttempts(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan koreksi ujian');
    } finally {
      setBusyReviewId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        {mode ? (
          <div>
            <h2 className="font-display font-extrabold text-base uppercase">
              {mode === 'bank_soal'
                ? `Bank Soal Mata Kuliah (${bankSoals.length} Soal)`
                : `Jadwal Ujian & Koreksi (${exams.length} Ujian)`}
            </h2>
            <p className="text-xs text-zinc-500">
              {mode === 'bank_soal'
                ? 'Soal di sini otomatis tersedia untuk Quiz Sesi maupun UTS/UAS.'
                : 'Pilih ujian untuk mengoreksi jawaban esai dan melihat skor peserta.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSubTab('ujian')}
              className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                activeTab === 'ujian'
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              1. Ujian &amp; Koreksi ({exams.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('bank_soal')}
              className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                activeTab === 'bank_soal'
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              2. Bank Soal MK ({bankSoals.length})
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(!mode || mode === 'bank_soal') && (
            <button
              type="button"
              onClick={() => setSoalModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Soal
            </button>
          )}
          {(!mode || mode === 'ujian') && (
            <button
              type="button"
              onClick={() => setExamModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Jadwalkan Ujian
            </button>
          )}
        </div>
      </div>

      <LecturerCreateSoalModal
        open={soalModalOpen}
        mataKuliahId={mataKuliahId}
        onClose={() => setSoalModalOpen(false)}
        onError={onError}
        onNotice={onNotice}
        onCreated={loadExams}
      />

      <LecturerCreateExamModal
        open={examModalOpen}
        kelasId={kelasId}
        onClose={() => setExamModalOpen(false)}
        onError={onError}
        onNotice={onNotice}
        onCreated={async (examId) => {
          setSelectedExamId(examId);
          setSubTab('ujian');
          await loadExams();
        }}
      />

      <LecturerExamResultsSection
        activeSubTab={activeTab}
        bankSoals={bankSoals}
        exams={exams}
        selectedExamId={selectedExamId}
        attempts={attempts}
        scoreInputs={scoreInputs}
        busyReviewId={busyReviewId}
        busyDeleteSoalId={busyDeleteSoalId}
        onDeleteSoal={(id) => void handleDeleteSoal(id)}
        onSelectExamId={setSelectedExamId}
        onScoreInputChange={(id, next) =>
          setScoreInputs((prev) => ({ ...prev, [id]: next }))
        }
        onReviewAttempt={(id) => void handleReviewAttempt(id)}
        onError={onError}
      />
    </div>
  );
}
