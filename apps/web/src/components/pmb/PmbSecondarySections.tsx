import { CheckCircle2, CreditCard, Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { CAMPUS_INFO } from '../../data/campusData';
import type { PmbTrackResult } from '../../lib/api';

interface PmbHeroHeaderProps {
  tab: 'daftar' | 'lacak';
  onChangeTab: (tab: 'daftar' | 'lacak') => void;
}

export function PmbHeroHeader({ tab, onChangeTab }: PmbHeroHeaderProps) {
  return (
    <section className="relative overflow-hidden bg-[#18181B] text-white border-b border-zinc-200">
      <img
        src="/images/banners/pmb-hero.jpg"
        alt="Mahasiswa STIEPI berkolaborasi di kampus lounge modern"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/30" />
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 sm:py-24">
        <div className="inline-block bg-[#DC171F] text-white font-mono text-xs font-bold uppercase tracking-[0.2em] px-3 py-1 mb-4">
          PMB ONLINE // {CAMPUS_INFO.shortName} PADANG
        </div>
        <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight leading-[0.98] max-w-4xl">
          PENERIMAAN MAHASISWA BARU
        </h1>
        <p className="text-sm sm:text-base text-white/85 max-w-2xl mt-4 leading-relaxed">
          Daftar program S1 Manajemen &amp; S1 Akuntansi (terakreditasi LAMEMBA) secara online,
          unggah berkas, dapatkan nomor pendaftaran instan, dan lacak status kelulusan tanpa harus
          datang ke kampus.
        </p>

        <div className="flex flex-wrap gap-3 mt-8">
          <button
            type="button"
            onClick={() => onChangeTab('daftar')}
            className={`px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
              tab === 'daftar'
                ? 'bg-white text-[#18181B]'
                : 'bg-white/15 text-white border border-white/40 hover:bg-white/25'
            }`}
          >
            Formulir Pendaftaran
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('lacak')}
            className={`px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
              tab === 'lacak'
                ? 'bg-white text-[#18181B]'
                : 'bg-white/15 text-white border border-white/40 hover:bg-white/25'
            }`}
          >
            Lacak Status Kelulusan
          </button>
        </div>
      </div>
    </section>
  );
}

export interface PmbSubmitResultSummary {
  noPendaftaran: string;
  transactionId: string;
  orderId: string;
  amount: string | number;
  status?: string;
  redirectUrl?: string | null;
}

interface PmbRegistrationSuccessCardProps {
  submitResult: PmbSubmitResultSummary;
  onPayNow: () => void;
  onTrackNow: () => void;
  onReset: () => void;
}

export function PmbRegistrationSuccessCard({
  submitResult,
  onPayNow,
  onTrackNow,
  onReset,
}: PmbRegistrationSuccessCardProps) {
  return (
    <div className="p-8 bg-[#F7F5F0] rounded-2xl border border-zinc-200 space-y-4">
      <CheckCircle2 className="w-10 h-10 text-[#DC171F]" />
      <h2 className="font-display font-extrabold text-2xl uppercase">
        PENDAFTARAN BERHASIL TERCATAT
      </h2>
      <p className="text-sm text-zinc-600">
        Simpan nomor pendaftaran di bawah ini untuk memantau verifikasi pembayaran &amp; hasil
        seleksi:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="p-4 bg-white rounded-xl border border-zinc-200">
          <div className="font-mono text-[11px] text-zinc-500 uppercase">No. Pendaftaran</div>
          <div className="font-mono font-bold text-base mt-1">{submitResult.noPendaftaran}</div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-zinc-200">
          <div className="font-mono text-[11px] text-zinc-500 uppercase">Order ID Billing</div>
          <div className="font-mono font-bold text-sm mt-1 break-all">{submitResult.orderId}</div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-zinc-200">
          <div className="font-mono text-[11px] text-zinc-500 uppercase">Biaya Pendaftaran</div>
          <div className="font-mono font-bold text-base mt-1">
            Rp {Number(submitResult.amount).toLocaleString('id-ID')}
          </div>
        </div>
      </div>
      <div className="pt-3 flex flex-wrap gap-3">
        {Number(submitResult.amount) > 0 && submitResult.status !== 'settlement' && (
          <button
            type="button"
            onClick={onPayNow}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#DC171F] text-white text-xs font-semibold cursor-pointer hover:bg-red-700"
          >
            <CreditCard className="w-3.5 h-3.5" /> Bayar Biaya Pendaftaran
          </button>
        )}
        <button
          type="button"
          onClick={onTrackNow}
          className="px-6 py-2.5 rounded-full bg-[#18181B] text-white text-xs font-semibold cursor-pointer"
        >
          Lacak Status Sekarang
        </button>
        <button
          type="button"
          onClick={onReset}
          className="px-6 py-2.5 rounded-full border border-zinc-300 text-xs font-semibold cursor-pointer"
        >
          Daftar Peserta Lain
        </button>
      </div>
    </div>
  );
}

interface PmbTrackPanelProps {
  trackNo: string;
  onChangeTrackNo: (value: string) => void;
  tracking: boolean;
  trackError: string | null;
  trackResult: PmbTrackResult | null;
  onSubmitTrack: (e: FormEvent) => void;
}

export function PmbTrackPanel({
  trackNo,
  onChangeTrackNo,
  tracking,
  trackError,
  trackResult,
  onSubmitTrack,
}: PmbTrackPanelProps) {
  return (
    <div className="p-8 bg-[#F7F5F0] rounded-2xl border border-zinc-200 space-y-6">
      <h2 className="font-display font-extrabold text-2xl uppercase">
        LACAK STATUS PENDAFTARAN &amp; KELULUSAN
      </h2>
      <form onSubmit={onSubmitTrack} className="flex flex-col sm:flex-row gap-3">
        <input
          required
          value={trackNo}
          onChange={(e) => onChangeTrackNo(e.target.value)}
          placeholder="Masukkan No. Pendaftaran (misal: PMB-2026-XXXX)"
          className="flex-1 px-4 py-3 rounded-full bg-white border border-zinc-300 text-sm font-mono"
        />
        <button
          type="submit"
          disabled={tracking}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#18181B] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          <Search className="w-4 h-4" />
          {tracking ? 'Mencari...' : 'Lacak'}
        </button>
      </form>

      {trackError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {trackError}
        </div>
      )}

      {trackResult && (
        <div className="p-6 bg-white rounded-xl border border-zinc-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-[#DC171F]">
              {trackResult.noPendaftaran}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#F4F1EA] text-xs font-mono font-bold uppercase">
              {trackResult.status}
            </span>
          </div>
          <h3 className="font-display font-bold text-xl">{trackResult.namaLengkap}</h3>
          <p className="text-xs text-zinc-600">
            {trackResult.prodiPilihan1.jenjang} {trackResult.prodiPilihan1.namaProdi} •{' '}
            {trackResult.period.namaGelombang} ({trackResult.period.jalur})
          </p>
          {trackResult.catatanSeleksi && (
            <div className="p-3 rounded-lg bg-[#F7F5F0] text-xs text-zinc-700">
              Catatan Seleksi: {trackResult.catatanSeleksi}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PmbWorkflowSidebar() {
  return (
    <aside className="lg:col-span-4 space-y-6">
      <div className="p-6 bg-[#F7F5F0] rounded-2xl border border-zinc-200 space-y-4">
        <h3 className="font-display font-extrabold text-lg uppercase">ALUR REGISTRASI PMB</h3>
        <ol className="space-y-3 text-xs text-zinc-700 leading-relaxed">
          <li>
            <strong className="font-mono text-[#18181B]">01. ISI FORM &amp; UPLOAD BERKAS</strong>
            <p className="text-zinc-500">Pilih gelombang, prodi S1, dan unggah KTP/Ijazah.</p>
          </li>
          <li>
            <strong className="font-mono text-[#18181B]">02. PEMBAYARAN OTOMATIS</strong>
            <p className="text-zinc-500">
              Status otomatis berubah menjadi <em>verified</em> begitu pembayaran terkonfirmasi.
            </p>
          </li>
          <li>
            <strong className="font-mono text-[#18181B]">03. SELEKSI &amp; GENERATE NIM</strong>
            <p className="text-zinc-500">
              Peserta yang lulus langsung dikonversi menjadi akun Mahasiswa beserta NIM resmi.
            </p>
          </li>
        </ol>
      </div>
    </aside>
  );
}
