import { CreateTicketSchema } from '@mystiepi/shared';
import { FileCheck2, MessageSquarePlus, Scale, Search, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CAMPUS_INFO } from '../data/campusData';
import { publicApi, type PublicTicketTrackResult } from '../lib/api';
import { validateWithSchema } from '../lib/validation';

const PPID_CLASSIFICATIONS = [
  {
    code: '01 // BERKALA',
    title: 'Informasi Berkala',
    desc: 'Kalender akademik, ringkasan laporan keuangan tahunan, laporan AMI, dan pengumuman PMB.',
  },
  {
    code: '02 // SERTA MERTA',
    title: 'Informasi Serta Merta',
    desc: 'Pengumuman darurat kampus, perubahan jadwal akademik mendadak, dan kebijakan rektorat/ketua.',
  },
  {
    code: '03 // SETIAP SAAT',
    title: 'Informasi Setiap Saat',
    desc: 'SK Akreditasi LAMEMBA, panduan akademik, daftar prodi, struktur organisasi, dan unit layanan.',
  },
  {
    code: '04 // PENGADUAN',
    title: 'Pengaduan & Helpdesk',
    desc: 'Laporan kendala layanan akademik, fasilitas kampus, atau bantuan teknis portal MySTIEPI.',
  },
];

export function PpidPage() {
  const [kategori, setKategori] = useState<
    'PPID_INFORMASI' | 'PPID_KEBERATAN' | 'PENGADUAN_LAYANAN' | 'HELPDESK_LMS'
  >('PPID_INFORMASI');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [namaPelapor, setNamaPelapor] = useState('');
  const [emailPelapor, setEmailPelapor] = useState('');
  const [subjek, setSubjek] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [lampiranUrl, setLampiranUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdTicketNo, setCreatedTicketNo] = useState<string | null>(null);

  const [trackCode, setTrackCode] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackErr, setTrackErr] = useState<string | null>(null);
  const [trackedTicket, setTrackedTicket] = useState<PublicTicketTrackResult | null>(null);

  const handleSubmitTicket = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateTicketSchema, {
      kategori,
      is_anonymous: isAnonymous,
      ...(!isAnonymous
        ? { pemohon_nama: namaPelapor, pemohon_email: emailPelapor }
        : {}),
      subjek,
      deskripsi,
      ...(lampiranUrl.trim() ? { lampiran_url: lampiranUrl.trim() } : {}),
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await publicApi.createTicket(parsed.data);
      setCreatedTicketNo(res.data.ticketNumber);
      setTrackCode(res.data.ticketNumber);
      setSubjek('');
      setDeskripsi('');
      setLampiranUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim tiket PPID');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackTicket = async (e: FormEvent) => {
    e.preventDefault();
    if (!trackCode.trim()) return;
    setTrackLoading(true);
    setTrackErr(null);
    setTrackedTicket(null);
    try {
      const res = await publicApi.trackTicket(trackCode.trim());
      setTrackedTicket(res.data);
    } catch (err) {
      setTrackErr(err instanceof Error ? err.message : 'Tiket tidak ditemukan');
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <div className="bg-white text-[#18181B]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#18181B] text-white border-b border-zinc-200">
        <img
          src="/images/banners/layanan-hero.jpg"
          alt="Layanan PPID dan Pengaduan STIEPI Padang"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/30" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 sm:py-24">
          <div className="inline-block bg-[#DC171F] text-white font-mono text-xs font-bold uppercase tracking-[0.2em] px-3 py-1 mb-4">
            PPID &amp; PENGADUAN // {CAMPUS_INFO.shortName} PADANG
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight leading-[0.98] max-w-4xl">
            PEJABAT PENGELOLA INFORMASI &amp; DOKUMENTASI
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl mt-4 leading-relaxed">
            Kanal resmi keterbukaan informasi publik, pengajuan keberatan, pengaduan layanan kampus,
            serta pelacakan progres tiket secara transparan (dengan opsi anonim).
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link
              to="/unduh"
              className="px-6 py-2.5 rounded-full bg-white text-[#18181B] text-xs font-semibold uppercase tracking-wider hover:bg-[#F4F1EA]"
            >
              Buka Pusat Unduh Dokumen
            </Link>
            <Link
              to="/berita"
              className="px-6 py-2.5 rounded-full border border-white/60 text-white text-xs font-semibold uppercase tracking-wider hover:bg-white/15"
            >
              Lihat Berita &amp; Agenda
            </Link>
          </div>
        </div>
      </section>

      {/* Klasifikasi Informasi Publik */}
      <section className="max-w-7xl mx-auto px-6 py-14 border-b border-zinc-200">
        <div className="mb-8">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight">
            KLASIFIKASI LAYANAN &amp; INFORMASI PUBLIK
          </h2>
          <p className="text-sm text-zinc-500 mt-1">
            Standar layanan informasi mengacu pada prinsip transparansi perguruan tinggi LLDIKTI X.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PPID_CLASSIFICATIONS.map((item) => (
            <div key={item.code} className="p-6 bg-[#F7F5F0] rounded-2xl space-y-2">
              <div className="font-mono text-[11px] font-bold text-[#DC171F]">{item.code}</div>
              <h3 className="font-sans font-bold text-base">{item.title}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          <div className="p-5 rounded-2xl border border-zinc-200 flex items-start gap-3">
            <FileCheck2 className="w-5 h-5 text-[#DC171F] shrink-0 mt-0.5" />
            <div className="text-xs">
              <strong className="block font-sans text-sm mb-0.5">1. Ajukan Permohonan</strong>
              <span className="text-zinc-600">
                Isi form permohonan atau pengaduan di bawah dan catat nomor tiket unik Anda.
              </span>
            </div>
          </div>
          <div className="p-5 rounded-2xl border border-zinc-200 flex items-start gap-3">
            <Scale className="w-5 h-5 text-[#DC171F] shrink-0 mt-0.5" />
            <div className="text-xs">
              <strong className="block font-sans text-sm mb-0.5">2. Verifikasi &amp; SLA 10 Hari</strong>
              <span className="text-zinc-600">
                Petugas PPID memproses permohonan maksimal 10 hari kerja (+7 hari perpanjangan).
              </span>
            </div>
          </div>
          <div className="p-5 rounded-2xl border border-zinc-200 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#DC171F] shrink-0 mt-0.5" />
            <div className="text-xs">
              <strong className="block font-sans text-sm mb-0.5">3. Opsi Pelapor Anonim</strong>
              <span className="text-zinc-600">
                Untuk pengaduan sensitif, identitas Anda tetap terlindungi jika memilih mode anonim.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Form & Track */}
      <section className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <form
          onSubmit={handleSubmitTicket}
          className="lg:col-span-7 p-5 sm:p-8 bg-[#F7F5F0] rounded-2xl space-y-5"
        >
          <div className="flex items-center gap-2 text-[#DC171F] font-mono text-xs font-bold uppercase">
            <MessageSquarePlus className="w-4 h-4" /> Formulir Resmi PPID &amp; Pengaduan
          </div>
          <h2 className="font-display font-extrabold text-2xl uppercase">
            KIRIM PERMOHONAN ATAU PENGADUAN
          </h2>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}
          {createdTicketNo && (
            <div className="p-4 rounded-xl bg-white border border-[#DC171F] text-xs space-y-1">
              <div className="font-bold text-[#DC171F]">Tiket berhasil dikirim!</div>
              <div>
                Simpan Nomor Tiket Anda: <strong className="font-mono">{createdTicketNo}</strong>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                Kategori Layanan *
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as typeof kategori)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
              >
                <option value="PPID_INFORMASI">PPID — Permohonan Informasi</option>
                <option value="PPID_KEBERATAN">PPID — Pengajuan Keberatan</option>
                <option value="PENGADUAN_LAYANAN">Pengaduan Layanan Kampus</option>
                <option value="HELPDESK_LMS">Helpdesk Teknis MySTIEPI</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                />
                Kirim secara Anonim (Tanpa Identitas)
              </label>
            </div>
          </div>

          {!isAnonymous && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                  Nama Pelapor *
                </label>
                <input
                  required
                  value={namaPelapor}
                  onChange={(e) => setNamaPelapor(e.target.value)}
                  placeholder="Nama lengkap"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                  Email Pelapor *
                </label>
                <input
                  type="email"
                  required
                  value={emailPelapor}
                  onChange={(e) => setEmailPelapor(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
              Subjek *
            </label>
            <input
              required
              value={subjek}
              onChange={(e) => setSubjek(e.target.value)}
              placeholder="Contoh: Permohonan salinan SK Akreditasi"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
              Uraian Lengkap *
            </label>
            <textarea
              required
              rows={4}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Jelaskan rincian informasi atau pengaduan Anda..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
              Lampiran Pendukung (Opsional, PDF/Gambar)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              disabled={uploadingFile}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploadingFile(true);
                setError(null);
                publicApi
                  .uploadTicketAttachment(file)
                  .then((res) => setLampiranUrl(res.data.file_url))
                  .catch((err) =>
                    setError(err instanceof Error ? err.message : 'Gagal mengunggah lampiran')
                  )
                  .finally(() => setUploadingFile(false));
              }}
              className="w-full text-xs text-zinc-600"
            />
            {lampiranUrl && (
              <div className="mt-1 font-mono text-[11px] text-emerald-700">
                Lampiran siap dikirim.
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || uploadingFile}
            className="px-7 py-3 rounded-full bg-[#18181B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
          >
            {uploadingFile ? 'Mengunggah Lampiran...' : submitting ? 'Mengirim...' : 'Kirim Tiket PPID'}
          </button>
        </form>

        <div className="lg:col-span-5 p-5 sm:p-8 bg-[#F7F5F0] rounded-2xl space-y-5 h-fit">
          <div className="flex items-center gap-2 text-[#DC171F] font-mono text-xs font-bold uppercase">
            <Search className="w-4 h-4" /> Tracking Publik
          </div>
          <h2 className="font-display font-extrabold text-xl uppercase">
            LACAK STATUS TIKET PPID
          </h2>
          <p className="text-xs text-zinc-600">
            Masukkan nomor tiket Anda untuk melihat status tindak lanjut dan jawaban resmi petugas.
          </p>
          <form onSubmit={handleTrackTicket} className="flex flex-col sm:flex-row gap-2">
            <input
              required
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
              placeholder="Nomor Tiket (TKT-...)"
              className="flex-1 px-4 py-2.5 rounded-full bg-white border border-zinc-300 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={trackLoading}
              className="px-5 py-2.5 rounded-full bg-[#18181B] text-white text-xs font-semibold cursor-pointer"
            >
              {trackLoading ? '...' : 'Lacak'}
            </button>
          </form>

          {trackErr && <p className="text-xs text-red-600">{trackErr}</p>}
          {trackedTicket && (
            <div className="p-5 bg-white rounded-xl border border-zinc-200 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-[#DC171F]">
                  {trackedTicket.ticketNumber}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4F1EA] font-mono uppercase font-bold">
                  {trackedTicket.status}
                </span>
              </div>
              <div className="font-bold text-sm">{trackedTicket.subjek}</div>
              <p className="text-zinc-600">{trackedTicket.deskripsi}</p>
              {trackedTicket.responseText && (
                <div className="p-3 rounded-lg bg-[#F7F5F0] mt-2">
                  <strong>Tanggapan Petugas:</strong>
                  <p className="mt-1 text-zinc-700">{trackedTicket.responseText}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
