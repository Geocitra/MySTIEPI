import { Award, ClipboardCheck, FileCheck2 } from 'lucide-react';
import { InfoTooltip } from '../../components/ui/InfoTooltip';
import { useCallback, useEffect, useState } from 'react';
import { AssessorLspReviewTab } from '../../components/assessor/AssessorLspReviewTab';
import { AssessorPraAsesmenPanel } from '../../components/assessor/AssessorPraAsesmenPanel';
import { AssessorTrainingTab } from '../../components/assessor/AssessorTrainingTab';
import {
  lecturerApi,
  type AssessorSkemaItem,
  type ExamAttemptAdminItem,
  type SkemaEnrollmentItem,
} from '../../lib/lecturerApi';
import type { ExamItem } from '../../lib/studentApi';

export function AssessorAcademyPage() {
  const [tab, setTab] = useState<'training' | 'pra_asesmen' | 'lsp'>('training');
  const [skemas, setSkemas] = useState<AssessorSkemaItem[]>([]);
  const [selectedSkemaId, setSelectedSkemaId] = useState('');
  const [enrollments, setEnrollments] = useState<SkemaEnrollmentItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [attempts, setAttempts] = useState<ExamAttemptAdminItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void lecturerApi
      .listMyAssessorSkemas()
      .then((res) => setSkemas(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat skema tugas'));
  }, []);

  const filteredSkemas = skemas.filter((s) =>
    tab === 'training' ? s.programKind === 'PELATIHAN' : s.programKind === 'SERTIFIKASI_LSP'
  );
  const selectedSkema = filteredSkemas.find((s) => s.id === selectedSkemaId) ?? null;

  const loadSkemaDetails = useCallback(async (skemaId: string, mode: 'training' | 'pra_asesmen' | 'lsp') => {
    if (!skemaId) return;
    setError(null);
    try {
      if (mode === 'training' || mode === 'pra_asesmen') {
        const res = await lecturerApi.listSkemaEnrollments(skemaId);
        setEnrollments(res.data);
      } else {
        const res = await lecturerApi.listExamsBySkema(skemaId);
        setExams(res.data);
        setAttempts([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail peserta skema');
    }
  }, []);

  useEffect(() => {
    setSelectedSkemaId('');
    setEnrollments([]);
    setExams([]);
    setSelectedExamId('');
    setAttempts([]);
  }, [tab]);

  useEffect(() => {
    if (selectedSkemaId) {
      void loadSkemaDetails(selectedSkemaId, tab);
    }
  }, [selectedSkemaId, tab, loadSkemaDetails]);

  const loadAttempts = useCallback(async () => {
    if (!selectedExamId) return;
    try {
      const res = await lecturerApi.listExamAttempts(selectedExamId);
      setAttempts(res.data);
    } catch (err) {
      setAttempts([]);
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar peserta ujian');
    }
  }, [selectedExamId]);

  useEffect(() => {
    void loadAttempts();
  }, [loadAttempts]);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div>
        <h1 className="inline-flex items-center gap-2 font-display font-extrabold text-2xl sm:text-3xl uppercase">
          <span>Workspace Instruktur &amp; Asesor LSP</span>
          <InfoTooltip
            title="Alur Instruktur & Asesor"
            description="Catat kehadiran pelatihan, tinjau berkas Pra-Asesmen APL-01/02, lalu tetapkan status kompeten agar peserta dapat memperoleh sertifikat QR."
          />
        </h1>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('training')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            tab === 'training' ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-700'
          }`}
        >
          <ClipboardCheck className="w-3.5 h-3.5" /> Kehadiran Pelatihan (Online/Offline)
        </button>
        <button
          type="button"
          onClick={() => setTab('pra_asesmen')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            tab === 'pra_asesmen' ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-700'
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" /> Pra-Asesmen APL-01/02
        </button>
        <button
          type="button"
          onClick={() => setTab('lsp')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            tab === 'lsp' ? 'bg-[#DC171F] text-white' : 'bg-[#F7F5F0] text-zinc-700'
          }`}
        >
          <Award className="w-3.5 h-3.5" /> Review Asesor BNSP &amp; Sertifikat
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      <select
        value={selectedSkemaId}
        onChange={(e) => setSelectedSkemaId(e.target.value)}
        className="w-full max-w-xl px-4 py-3 rounded-xl bg-white border border-zinc-300 text-xs font-bold"
      >
        <option value="">
          -- Pilih Skema Tugas ({tab === 'training' ? 'Pelatihan' : 'Sertifikasi LSP'}) --
        </option>
        {filteredSkemas.map((s) => (
          <option key={s.id} value={s.id}>
            [{s.deliveryMode}] {s.kodeSkema} — {s.namaSkema}
          </option>
        ))}
      </select>

      {tab === 'training' && selectedSkema && (
        <AssessorTrainingTab
          skema={selectedSkema}
          enrollments={enrollments}
          onRefresh={() => loadSkemaDetails(selectedSkema.id, 'training')}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'pra_asesmen' && selectedSkema && (
        <AssessorPraAsesmenPanel
          enrollments={enrollments}
          onRefresh={() => loadSkemaDetails(selectedSkema.id, 'pra_asesmen')}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'lsp' && selectedSkema && (
        <AssessorLspReviewTab
          exams={exams}
          selectedExamId={selectedExamId}
          onSelectExamId={setSelectedExamId}
          attempts={attempts}
          onRefreshAttempts={loadAttempts}
          onError={setError}
          onNotice={setNotice}
        />
      )}
    </section>
  );
}
