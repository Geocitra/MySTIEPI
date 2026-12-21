import { AiStudyQuerySchema } from '@mystiepi/shared';
import { BookOpen, Bot, RotateCcw, Send, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { studentApi, type BahanAjarItem } from '../../../lib/studentApi';
import { formatBahanAjarType } from '../../../lib/uiLabels';
import { validateWithSchema } from '../../../lib/validation';
import { useStudentClassContext } from '../StudentClassLayout';

interface AiChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  citations?: Array<{ title: string; source: string }>;
  materialTitle?: string;
}

const QUICK_PROMPTS = [
  'Ringkas poin utama materi ini',
  'Berikan contoh kasus nyata di bisnis/perbankan',
  'Buatkan 3 soal latihan & pembahasannya',
  'Jelaskan istilah sulit pada topik ini',
];

const WELCOME_MESSAGE: AiChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Halo! Saya Asisten Belajar AI untuk kelas ini. Pilih materi referensi di atas (opsional) lalu ketik pertanyaan atau klik salah satu pertanyaan cepat di bawah.',
};

export function StudentTanyaAiSection() {
  const { kelasId, sesiList = [], setError } = useStudentClassContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialBahanId = searchParams.get('bahanId') ?? '';

  const [rbvList, setRbvList] = useState<BahanAjarItem[]>([]);
  const [selectedBahanId, setSelectedBahanId] = useState(initialBahanId);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  const storageKey = `mystiepi_ai_chat_${kelasId}`;
  const [messages, setMessages] = useState<AiChatMessage[]>(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as AiChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
    return [WELCOME_MESSAGE];
  });

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialBahanId && initialBahanId !== selectedBahanId) {
      setSelectedBahanId(initialBahanId);
    }
  }, [initialBahanId, selectedBahanId]);

  useEffect(() => {
    void studentApi
      .listRbv()
      .then((res) => setRbvList(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat daftar materi'));
  }, [setError]);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
    } catch {
      // Abaikan error penyimpanan
    }
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, storageKey]);

  const contextMaterials = useMemo(() => {
    const map = new Map<string, { id: string; judul: string; tipe: string }>();
    for (const s of sesiList) {
      for (const sm of s.subModuls ?? []) {
        for (const b of sm.bahanAjars) {
          map.set(b.id, { id: b.id, judul: b.judul, tipe: b.tipe });
        }
      }
      for (const b of s.bahanAjars ?? []) {
        if (!map.has(b.id)) map.set(b.id, { id: b.id, judul: b.judul, tipe: b.tipe });
      }
    }
    for (const b of rbvList) {
      if (!map.has(b.id)) map.set(b.id, { id: b.id, judul: b.judul, tipe: b.tipe });
    }
    return Array.from(map.values());
  }, [sesiList, rbvList]);

  const activeMaterial = contextMaterials.find((m) => m.id === selectedBahanId) ?? null;

  const handleSelectContext = (nextId: string) => {
    setSelectedBahanId(nextId);
    const next = new URLSearchParams(searchParams);
    if (nextId) next.set('bahanId', nextId);
    else next.delete('bahanId');
    setSearchParams(next, { replace: true });
  };

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // Abaikan
    }
  };

  const sendPrompt = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const parsed = validateWithSchema(AiStudyQuerySchema, {
      kelas_id: kelasId,
      ...(selectedBahanId ? { bahan_ajar_id: selectedBahanId } : {}),
      prompt: trimmed,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      materialTitle: activeMaterial?.judul,
    };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);
    setError(null);

    try {
      const res = await studentApi.askAiStudyAssistant(parsed.data);
      const citations = (res.data.citations ?? []) as Array<{ title: string; source: string }>;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.data.answer,
          citations,
        },
      ]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Asisten Belajar AI gagal merespons';
      setError(errMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Maaf, permintaan belum berhasil diproses: ${errMsg}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(prompt);
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col">
      {/* Header Chat */}
      <div className="px-5 py-4 bg-[#18181B] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#DC171F] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="font-display font-extrabold text-base uppercase leading-tight">
              Asisten Belajar AI Kelas
            </h2>
            <p className="text-[11px] text-zinc-300">
              Tanya ringkasan topik, contoh kasus, atau latihan soal sesuai materi kelas
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/elearning/kelas/${kelasId}/materi`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-mono text-[10px] font-bold uppercase"
          >
            <BookOpen className="w-3 h-3" />
            Lihat Materi
          </Link>
          <button
            type="button"
            onClick={handleResetChat}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Percakapan Baru
          </button>
        </div>
      </div>

      {/* Konteks Materi */}
      <div className="px-5 py-3 bg-[#F7F5F0] border-b border-zinc-200 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] font-bold uppercase text-zinc-500 shrink-0">
          Fokus Materi:
        </span>
        <select
          aria-label="Pilih bahan ajar referensi AI"
          value={selectedBahanId}
          onChange={(e) => handleSelectContext(e.target.value)}
          className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-white border border-zinc-300 text-xs text-[#18181B]"
        >
          <option value="">Semua Konteks Mata Kuliah</option>
          {contextMaterials.map((b) => (
            <option key={b.id} value={b.id}>
              {b.judul} ({formatBahanAjarType(b.tipe)})
            </option>
          ))}
        </select>
      </div>

      {/* Thread Percakapan */}
      <div
        ref={scrollRef}
        className="p-4 sm:p-5 space-y-4 bg-[#FAF8F5] min-h-[320px] max-h-[520px] overflow-y-auto"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`flex items-end gap-2 max-w-[88%] ${
                msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-[#18181B] text-white flex items-center justify-center shrink-0 mb-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}
              <div
                className={`px-4 py-3 rounded-2xl text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap shadow-xs ${
                  msg.role === 'user'
                    ? 'bg-[#18181B] text-white rounded-br-sm'
                    : 'bg-white text-[#18181B] border border-zinc-200 rounded-bl-sm'
                }`}
              >
                {msg.materialTitle && (
                  <div className="mb-1.5 font-mono text-[10px] uppercase text-zinc-300">
                    Konteks: {msg.materialTitle}
                  </div>
                )}
                {msg.text}
              </div>
            </div>

            {msg.citations && msg.citations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2 pl-9">
                {msg.citations.map((c, idx) => (
                  <span
                    key={`${c.title}-${idx}`}
                    className="px-2.5 py-0.5 rounded-full bg-white border border-zinc-200 font-mono text-[10px] text-zinc-600"
                  >
                    {c.title} • {c.source}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#18181B] text-white flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-white border border-zinc-200 text-[11px] font-mono text-zinc-500">
              Sedang menyusun penjelasan...
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2.5 bg-white border-t border-zinc-200 flex gap-1.5 overflow-x-auto">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => void sendPrompt(q)}
            className="shrink-0 px-3 py-1.5 rounded-full bg-[#F7F5F0] hover:bg-zinc-200 text-[11px] font-semibold text-[#18181B] cursor-pointer disabled:opacity-50 transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input & Guardrail */}
      <form onSubmit={handleSubmit} className="p-3 sm:p-4 bg-white border-t border-zinc-200 space-y-2">
        <div className="flex items-center gap-2">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Tanyakan ringkasan materi, konsep sulit, atau contoh soal..."
            className="flex-1 px-4 py-2.5 rounded-full bg-[#F7F5F0] border border-zinc-300 text-xs focus:outline-none focus:border-[#18181B]"
          />
          <button
            type="submit"
            disabled={loading || prompt.trim().length < 2}
            aria-label="Kirim pertanyaan AI"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#DC171F] hover:bg-red-700 text-white font-mono text-xs font-bold uppercase disabled:opacity-40 cursor-pointer transition-colors shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{loading ? 'Mengirim...' : 'Kirim'}</span>
          </button>
        </div>
        <p className="text-[11px] text-zinc-500 px-1">
          Asisten AI membantu memahami konsep &amp; latihan; tetap rujuk modul dosen serta kerjakan
          tugas dan ujian secara mandiri.
        </p>
      </form>
    </div>
  );
}
