import { AiStudyQuerySchema } from '@mystiepi/shared';
import { Bot, FileText } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { downloadAuthenticatedFile } from '../../../lib/api';
import { studentApi, type BahanAjarItem } from '../../../lib/studentApi';
import { validateWithSchema } from '../../../lib/validation';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentMateriAiSection() {
  const { kelasId, setError } = useStudentClassContext();
  const [rbvList, setRbvList] = useState<BahanAjarItem[]>([]);
  const [selectedBahanId, setSelectedBahanId] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiCitations, setAiCitations] = useState<Array<{ title: string; source: string }>>([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    void studentApi
      .listRbv()
      .then((res) => setRbvList(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat materi RBV'));
  }, [setError]);

  const handleAskAi = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(AiStudyQuerySchema, {
      kelas_id: kelasId,
      ...(selectedBahanId ? { bahan_ajar_id: selectedBahanId } : {}),
      prompt: aiPrompt,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const res = await studentApi.askAiStudyAssistant(parsed.data);
      setAiAnswer(res.data.answer);
      setAiCitations(
        (res.data.citations ?? []) as Array<{ title: string; source: string }>
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Asisten Belajar AI gagal merespons');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 space-y-3">
        <h2 className="font-display font-extrabold text-lg uppercase">Ruang Baca Virtual (RBV)</h2>
        {rbvList.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada materi bahan ajar yang tersedia.</p>
        ) : (
          rbvList.map((b) => (
            <div
              key={b.id}
              className="bg-white border border-zinc-200 rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-5 h-5 text-[#DC171F] shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{b.judul}</div>
                  <div className="font-mono text-[11px] text-zinc-500 uppercase">{b.tipe}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void studentApi.trackBahanAjarAccess(b.id).catch(() => {});
                  void downloadAuthenticatedFile(b.fileUrl, b.judul).catch((err) =>
                    setError(err instanceof Error ? err.message : 'Gagal mengunduh berkas')
                  );
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#F7F5F0] font-mono text-xs font-bold hover:bg-zinc-200 shrink-0 cursor-pointer"
              >
                Unduh
              </button>
            </div>
          ))
        )}
      </div>

      <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-[#DC171F]" />
          <h2 className="font-display font-extrabold text-lg uppercase">Asisten Belajar AI</h2>
        </div>
        <form onSubmit={handleAskAi} className="space-y-3">
          {rbvList.length > 0 && (
            <select
              aria-label="Pilih bahan ajar referensi AI"
              value={selectedBahanId}
              onChange={(e) => setSelectedBahanId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="">Semua Konteks Mata Kuliah</option>
              {rbvList.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.judul} ({b.tipe})
                </option>
              ))}
            </select>
          )}
          <textarea
            required
            rows={3}
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Tanyakan ringkasan materi atau konsep perkuliahan kelas ini..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="px-5 py-2.5 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer"
          >
            {aiLoading ? 'Menganalisis...' : 'Tanya AI Kelas'}
          </button>
        </form>
        {aiAnswer && (
          <div className="p-4 rounded-xl bg-[#F7F5F0] border border-zinc-200 text-xs leading-relaxed whitespace-pre-wrap space-y-2">
            <div>{aiAnswer}</div>
            {aiCitations.length > 0 && (
              <div className="pt-2 border-t border-zinc-200 flex flex-wrap gap-1.5">
                {aiCitations.map((c, idx) => (
                  <span
                    key={`${c.title}-${idx}`}
                    className="px-2 py-0.5 rounded-full bg-white border border-zinc-200 font-mono text-[10px] text-zinc-600"
                  >
                    {c.title} • {c.source}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
