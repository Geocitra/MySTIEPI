import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../../lib/api';

interface ChatItem {
  id: string;
  role: 'bot' | 'user';
  text: string;
  links?: Array<{ label: string; to: string }>;
}

const QUICK_QUESTIONS = [
  'Cara daftar PMB S1?',
  'Program studi & akreditasi?',
  'Pelatihan & Sertifikasi LSP?',
  'Apa itu STIEPI Investor Day?',
  'PPID & Pusat Unduh?',
];

const CAMPUS_SCOPE_REGEX =
  /(stiepi|kampus|kuliah|pmb|daftar|pendaftaran|lulus|prodi|manajemen|akuntansi|lamemba|biaya|lsp|sertifika|bnsp|investor\s*day|business\s*lab|sandbox|ppid|unduh|download|dokumen|akreditasi|berita|agenda|padang|alamat|lokasi|kontak|verifikasi|qr|halo|hai|selamat|info)/i;

function localFallbackReply(q: string): {
  text: string;
  links: Array<{ label: string; to: string }>;
} {
  if (!CAMPUS_SCOPE_REGEX.test(q)) {
    return {
      text: 'Maaf, STIEPI Bot hanya melayani pertanyaan seputar kampus STIE Perbankan Indonesia (STIEPI) Padang — seperti PMB Online, Program Studi, Sertifikasi LSP, PPID, Pusat Unduh, Investor Day, dan Berita Kampus.',
      links: [
        { label: 'Buka Portal PMB', to: '/pmb' },
        { label: 'Profil & Prodi', to: '/academics' },
      ],
    };
  }
  const lower = q.toLowerCase();
  if (/(pmb|daftar|kuliah|biaya)/.test(lower)) {
    return {
      text: 'Pendaftaran Mahasiswa Baru S1 Manajemen & Akuntansi dilakukan 100% online di halaman PMB. Anda juga bisa melacak status kelulusan dengan nomor pendaftaran.',
      links: [{ label: 'Buka Portal PMB', to: '/pmb' }],
    };
  }
  if (/(investor\s*day|business\s*lab|sandbox)/.test(lower)) {
    return {
      text: 'STIEPI Investor Day adalah ajang pitching semesteran bagi tenant Business Lab mahasiswa di hadapan mentor industri, mitra Bank Nagari, dan investor.',
      links: [{ label: 'Lihat Investor Day', to: '/investor-day' }],
    };
  }
  if (/(lsp|sertifika|bnsp|pelatihan|umum)/.test(lower)) {
    return {
      text: 'Di MySTIEPI, mahasiswa terdaftar mengikuti Lembaga Pelatihan (Online/Offline) terlebih dahulu sebelum uji Sertifikasi LSP. Peserta umum dapat melihat informasi atau diarahkan ke portal pelatihan umum.',
      links: [
        { label: 'Pelatihan & LSP', to: '/lsp' },
        { label: 'Verifikasi Sertifikat', to: '/verify' },
      ],
    };
  }
  if (/(ppid|unduh|download|akreditasi|dokumen)/.test(lower)) {
    return {
      text: 'Dokumen akreditasi, kalender akademik, buku panduan tersedia di Pusat Unduh, sedangkan permohonan informasi & pengaduan dapat diajukan di halaman PPID.',
      links: [
        { label: 'Pusat Unduh', to: '/unduh' },
        { label: 'Layanan PPID', to: '/ppid' },
      ],
    };
  }
  return {
    text: 'Kampus STIE Perbankan Indonesia berlokasi di Jl. Bunda Raya, Ulak Karang Utara, Padang ((0751) 7053735). Silakan pilih menu di bawah untuk info lebih lanjut.',
    links: [
      { label: 'PMB Online', to: '/pmb' },
      { label: 'Profil & Prodi', to: '/academics' },
    ],
  };
}

export function CampusChatbot({ hideFloating = false }: { hideFloating?: boolean }) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'bot',
      text: 'Halo! Saya Dara, asisten virtual STIEPI Padang. Ada yang bisa dibantu seputar PMB Online, Prodi S1, Sertifikasi LSP, Investor Day, atau PPID?',
      links: [
        { label: 'Daftar PMB', to: '/pmb' },
        { label: 'Pusat Unduh', to: '/unduh' },
        { label: 'Investor Day', to: '/investor-day' },
      ],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendQuestion = async (question: string) => {
    const trimmed = question.trim();
    if (trimmed.length < 2 || loading) return;

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await publicApi.publicChat(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: res.data.answer,
          links: res.data.suggested_links,
        },
      ]);
    } catch {
      const fb = localFallbackReply(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: fb.text,
          links: fb.links,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const isExcitedPose = hovered || open;

  if (hideFloating) return null;

  return (
    <div className="fixed bottom-0 right-3 sm:right-6 z-40 flex flex-col items-end max-w-[calc(100vw-1.5rem)]">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="mb-3 w-[calc(100vw-1.5rem)] sm:w-[400px] h-[520px] max-h-[74vh] bg-white border border-zinc-200 rounded-3xl shadow-[0_24px_64px_rgba(0,0,0,0.18)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#18181B] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-white/80 shrink-0 bg-[#F4F1EA]">
                  <img
                    src="/images/bot/ambassador-hover.png"
                    alt="Dara — Duta Virtual STIEPI"
                    className="w-full h-full object-cover object-top"
                  />
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#18181B]" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-bold text-sm leading-tight">
                      Tanya STIEPI
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DC171F] text-[9px] font-mono font-bold uppercase">
                      <Sparkles className="w-2.5 h-2.5" /> AI Kampus
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-white/70 mt-0.5">
                    Khusus Informasi Resmi STIEPI Padang
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup Chatbot"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F7F5F0]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`flex items-end gap-2 max-w-[90%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                      }`}
                  >
                    {msg.role === 'bot' && (
                      <img
                        src="/images/bot/ambassador-idle.png"
                        alt="STIEPI Bot"
                        className="w-6 h-6 rounded-full object-cover object-top border border-zinc-300 bg-[#F4F1EA] shrink-0 mb-0.5"
                      />
                    )}
                    <div
                      className={`px-4 py-3 rounded-2xl text-xs sm:text-[13px] leading-relaxed shadow-xs ${msg.role === 'user'
                        ? 'bg-[#18181B] text-white rounded-br-sm'
                        : 'bg-white text-[#18181B] border border-zinc-200/80 rounded-bl-sm'
                        }`}
                    >
                      {msg.text}
                    </div>
                  </div>

                  {msg.links && msg.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2 pl-8">
                      {msg.links.map((lnk) => (
                        <Link
                          key={lnk.to + lnk.label}
                          to={lnk.to}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-zinc-300 text-[11px] font-semibold text-[#DC171F] hover:bg-[#F4F1EA] transition-colors"
                        >
                          {lnk.label}
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 pl-1">
                  <img
                    src="/images/bot/ambassador-hover.png"
                    alt="Mengetik"
                    className="w-6 h-6 rounded-full object-cover object-top border border-zinc-300 bg-[#F4F1EA]"
                  />
                  <div className="px-3.5 py-2 rounded-2xl bg-white border border-zinc-200 text-[11px] font-mono text-zinc-500">
                    Sedang mencari info kampus...
                  </div>
                </div>
              )}
            </div>

            {/* Quick Questions */}
            <div className="px-3 py-2.5 bg-white border-t border-zinc-200 flex gap-1.5 overflow-x-auto">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendQuestion(q)}
                  className="shrink-0 px-3 py-1.5 rounded-full bg-[#F4F1EA] hover:bg-zinc-200 text-[11px] font-semibold text-[#18181B] cursor-pointer transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="p-3 bg-white border-t border-zinc-200 flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya PMB, Prodi, LSP, PPID..."
                className="flex-1 px-4 py-2.5 rounded-full bg-[#F7F5F0] border border-zinc-200 text-xs focus:outline-none focus:border-[#18181B]"
              />
              <button
                type="submit"
                disabled={loading || input.trim().length < 2}
                aria-label="Kirim pertanyaan"
                className="p-2.5 rounded-full bg-[#18181B] text-white disabled:opacity-40 hover:bg-zinc-800 cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Large Background-Free Cutout Ambassador Launcher (2 poses on hover) */}
      <div
        className="flex items-end"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Buka Tanya STIEPI Bot"
          className="relative w-28 h-28 sm:w-36 sm:h-36 bg-transparent border-0 p-0 cursor-pointer select-none focus:outline-none transition-transform duration-200 hover:scale-105"
        >
          <img
            src="/images/bot/ambassador-idle.png"
            alt="Dara — Sapaan STIEPI"
            className={`absolute inset-0 w-full h-full object-contain object-bottom drop-shadow-[0_10px_22px_rgba(0,0,0,0.28)] transition-opacity duration-200 ${
              isExcitedPose ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <img
            src="/images/bot/ambassador-hover.png"
            alt="Dara — Siap Membantu"
            className={`absolute inset-0 w-full h-full object-contain object-bottom drop-shadow-[0_12px_26px_rgba(29,78,216,0.32)] transition-opacity duration-200 ${
              isExcitedPose ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
