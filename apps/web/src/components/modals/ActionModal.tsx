import { CreateTicketSchema } from '@mystiepi/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import type { ModalContextData, ModalIntent } from '../../types/campus';

interface ActionModalProps {
  modalData: ModalContextData | null;
  onClose: () => void;
}

const INTENT_META: Record<ModalIntent, { badge: string; title: string; subtitle: string }> = {
  pmb: {
    badge: 'PMB // S1 REGULER & BEASISWA',
    title: 'DAFTAR KULIAH / KONSULTASI PMB',
    subtitle:
      'Kirim pertanyaan admisi Anda atau langsung lanjut ke formulir PMB Online untuk unggah berkas dan dapatkan nomor pendaftaran.',
  },
  lsp: {
    badge: 'ACADEMY & LSP // PELATIHAN → SERTIFIKASI',
    title: 'KONSULTASI PELATIHAN & SERTIFIKASI LSP',
    subtitle:
      'Program MySTIEPI Academy berfokus untuk Mahasiswa STIEPI (Pelatihan Online/Offline lalu lanjut uji kompetensi LSP). Peserta umum dapat berkonsultasi untuk diarahkan ke portal pelatihan umum.',
  },
  visit: {
    badge: 'SANDBOX & VENTURE NETWORK // PADANG',
    title: 'KUNJUNGI KAMPUS / PITCH IDE',
    subtitle:
      'Ingin meninjau Business Lab, hadir di STIEPI Investor Day, atau mengajukan kolaborasi project? Kirim permintaan Anda secara resmi.',
  },
};

function ActionModalContent({
  modalData,
  onClose,
}: {
  modalData: ModalContextData;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [statusType, setStatusType] = useState<'Umum' | 'Calon Mahasiswa' | 'Mahasiswa'>(
    modalData.intent === 'pmb' ? 'Calon Mahasiswa' : 'Umum'
  );
  const [notes, setNotes] = useState(
    modalData.subjectTitle ? `Minat: ${modalData.subjectTitle}` : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketNumber, setTicketNumber] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const subjectPrefix = modalData.subjectTitle ?? INTENT_META[modalData.intent].title;
    const parsed = validateWithSchema(CreateTicketSchema, {
      kategori: 'PENGADUAN_LAYANAN',
      is_anonymous: false,
      pemohon_nama: name.trim(),
      pemohon_email: email.trim(),
      subjek: `[${modalData.intent.toUpperCase()}] ${subjectPrefix}`.slice(0, 160),
      deskripsi: `Status: ${statusType} | WhatsApp: ${whatsapp.trim()} | Catatan: ${
        notes.trim() || 'Mohon informasi lebih lanjut.'
      }`,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await publicApi.createTicket(parsed.data);
      setTicketNumber(res.data.ticketNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim permintaan ke server');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.96 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-lg max-h-[88vh] overflow-y-auto my-auto bg-white border border-zinc-200 rounded-3xl shadow-2xl p-5 sm:p-7 relative text-[#18181B]"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup Modal"
        className="absolute top-4 right-4 p-2 rounded-full bg-[#F7F5F0] hover:bg-zinc-200 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>

      <span className="inline-block font-mono text-[11px] font-bold uppercase bg-[#1D4ED8] text-white px-3 py-1 rounded-full mb-3">
        {INTENT_META[modalData.intent].badge}
      </span>

      <h3 className="font-display font-extrabold text-2xl uppercase leading-tight mb-2 pr-8">
        {INTENT_META[modalData.intent].title}
      </h3>
      <p className="text-xs sm:text-sm text-zinc-600 mb-5 leading-relaxed">
        {INTENT_META[modalData.intent].subtitle}
      </p>

      {ticketNumber ? (
        <div className="bg-[#F7F5F0] rounded-2xl p-5 space-y-3 border border-zinc-200">
          <div className="flex items-center gap-2 font-display font-extrabold text-lg uppercase text-[#1D4ED8]">
            <CheckCircle2 className="w-6 h-6" />
            PERMINTAAN TERCATAT DI SISTEM
          </div>
          <p className="text-xs text-zinc-700 leading-relaxed">
            Terima kasih <strong>{name}</strong>. Permintaan Anda telah tercatat di database
            layanan kampus dengan nomor tiket{' '}
            <strong className="font-mono text-[#18181B]">{ticketNumber}</strong>.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to="/ppid"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white text-xs font-semibold"
            >
              Lacak Status Tiket <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-semibold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1">
              NAMA LENGKAP *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="cth. Raka Pratama"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1">
                EMAIL AKTIF *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@domain.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1">
                NO. WHATSAPP *
              </label>
              <input
                type="text"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1">
              STATUS PESERTA
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Umum', 'Calon Mahasiswa', 'Mahasiswa'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStatusType(option)}
                  className={`py-2 px-2 rounded-full border font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                    statusType === option
                      ? 'bg-[#18181B] text-white border-[#18181B]'
                      : 'bg-white text-zinc-700 border-zinc-300 hover:bg-[#F7F5F0]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1">
              CATATAN / MINAT *
            </label>
            <textarea
              required
              minLength={10}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tuliskan kebutuhan kunjungan, pitching, atau konsultasi..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-6 py-3 rounded-full bg-[#18181B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Mengirim...' : 'Kirim Permintaan'}
            </button>
            {modalData.intent === 'pmb' && (
              <Link
                to="/pmb"
                onClick={onClose}
                className="inline-flex items-center gap-1 px-5 py-3 rounded-full border border-zinc-300 text-xs font-semibold hover:bg-[#F7F5F0]"
              >
                Form PMB Lengkap <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </form>
      )}
    </motion.div>
  );
}

export function ActionModal({ modalData, onClose }: ActionModalProps) {
  return (
    <AnimatePresence>
      {modalData && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs overflow-y-auto flex items-start sm:items-center justify-center p-4 sm:p-6"
          onClick={onClose}
        >
          <ActionModalContent
            key={`${modalData.intent}-${modalData.subjectTitle ?? 'default'}`}
            modalData={modalData}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
