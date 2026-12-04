import { RegisterPmbApplicantSchema } from '@mystiepi/shared';
import { ArrowUpRight, CheckCircle2, FileUp, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ACADEMIC_PROGRAMS, CAMPUS_INFO } from '../data/campusData';
import {
  publicApi,
  type PmbPeriodItem,
  type PmbTrackResult,
  type ProdiItem,
} from '../lib/api';
import { validateWithSchema } from '../lib/validation';

export function PmbPage() {
  const [periods, setPeriods] = useState<PmbPeriodItem[]>([]);
  const [prodis, setProdis] = useState<ProdiItem[]>([]);
  const [tab, setTab] = useState<'daftar' | 'lacak'>('daftar');

  // Form state
  const [periodId, setPeriodId] = useState('');
  const [prodiId, setProdiId] = useState('');
  const [prodi2Id, setProdi2Id] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [email, setEmail] = useState('');
  const [noHp, setNoHp] = useState('');
  const [nik, setNik] = useState('');
  const [asalSekolah, setAsalSekolah] = useState('');
  const [isRpl, setIsRpl] = useState(false);
  const [asalPt, setAsalPt] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [berkasUrl, setBerkasUrl] = useState('');
  const [ijazahUrl, setIjazahUrl] = useState('');
  const [pasFotoUrl, setPasFotoUrl] = useState('');
  const [transkripRplUrl, setTranskripRplUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<{
    noPendaftaran: string;
    orderId: string;
    amount: string | number;
  } | null>(null);

  // Track state
  const [trackNo, setTrackNo] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackResult, setTrackResult] = useState<PmbTrackResult | null>(null);

  useEffect(() => {
    void Promise.all([publicApi.listPmbPeriods(), publicApi.listProdi()]).then(([pRes, prRes]) => {
      if (pRes?.data?.length) {
        setPeriods(pRes.data);
        setPeriodId(pRes.data[0].id);
      }
      if (prRes?.data?.length) {
        setProdis(prRes.data);
        setProdiId(prRes.data[0].id);
      }
    });
  }, []);

  const handleUploadBerkas = async (
    file: File | undefined,
    target: 'ktp' | 'ijazah' | 'foto' | 'rpl' = 'ktp'
  ) => {
    if (!file) return;
    setUploading(true);
    setSubmitError(null);
    try {
      const res = await publicApi.uploadPmbDocument(file);
      if (target === 'ktp') setBerkasUrl(res.data.file_url);
      else if (target === 'ijazah') setIjazahUrl(res.data.file_url);
      else if (target === 'foto') setPasFotoUrl(res.data.file_url);
      else setTranskripRplUrl(res.data.file_url);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal mengunggah berkas');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(RegisterPmbApplicantSchema, {
      period_id: periodId,
      prodi_pilihan_1_id: prodiId,
      ...(prodi2Id ? { prodi_pilihan_2_id: prodi2Id } : {}),
      nama_lengkap: namaLengkap,
      email,
      no_hp: noHp,
      nik,
      asal_sekolah: asalSekolah,
      is_rpl: isRpl,
      ...(isRpl && asalPt.trim() ? { asal_perguruan_tinggi: asalPt.trim() } : {}),
      ...(berkasUrl ? { ktp_url: berkasUrl } : {}),
      ...(ijazahUrl ? { ijazah_url: ijazahUrl } : {}),
      ...(pasFotoUrl ? { pas_foto_url: pasFotoUrl } : {}),
      ...(isRpl && transkripRplUrl ? { transkrip_rpl_url: transkripRplUrl } : {}),
      ...(referralCode.trim() ? { referral_code: referralCode.trim() } : {}),
    });
    if ('message' in parsed) {
      setSubmitError(parsed.message);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await publicApi.registerPmb(parsed.data);
      setSubmitResult({
        noPendaftaran: res.data.applicant.noPendaftaran,
        orderId: res.data.transaction.orderId,
        amount: res.data.transaction.amount,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Pendaftaran gagal dikirim');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    if (!trackNo.trim()) return;
    setTracking(true);
    setTrackError(null);
    setTrackResult(null);
    try {
      const res = await publicApi.trackPmb(trackNo.trim());
      setTrackResult(res.data);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Nomor pendaftaran tidak ditemukan');
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="bg-white text-[#18181B]">
      {/* Header Lookbook */}
      <section className="relative overflow-hidden bg-[#18181B] text-white border-b border-zinc-200">
        <img
          src="/images/banners/pmb-hero.jpg"
          alt="Mahasiswa STIEPI berkolaborasi di kampus lounge modern"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/30" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 sm:py-24">
          <div className="inline-block bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase tracking-[0.2em] px-3 py-1 mb-4">
            PMB ONLINE // {CAMPUS_INFO.shortName} PADANG
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight leading-[0.98] max-w-4xl">
            PENERIMAAN MAHASISWA BARU
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl mt-4 leading-relaxed">
            Daftar program S1 Manajemen &amp; S1 Akuntansi (terakreditasi LAMEMBA) secara online,
            unggah berkas, dapatkan nomor pendaftaran instan, dan lacak status kelulusan tanpa
            harus datang ke kampus.
          </p>

          <div className="flex flex-wrap gap-3 mt-8">
            <button
              type="button"
              onClick={() => setTab('daftar')}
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
              onClick={() => setTab('lacak')}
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

      <section className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8">
          {tab === 'daftar' ? (
            submitResult ? (
              <div className="p-8 bg-[#F7F5F0] rounded-2xl border border-zinc-200 space-y-4">
                <CheckCircle2 className="w-10 h-10 text-[#1D4ED8]" />
                <h2 className="font-display font-extrabold text-2xl uppercase">
                  PENDAFTARAN BERHASIL TERCATAT
                </h2>
                <p className="text-sm text-zinc-600">
                  Simpan nomor pendaftaran di bawah ini untuk memantau verifikasi pembayaran &amp;
                  hasil seleksi:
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
                  <button
                    type="button"
                    onClick={() => {
                      setTrackNo(submitResult.noPendaftaran);
                      setTab('lacak');
                    }}
                    className="px-6 py-2.5 rounded-full bg-[#18181B] text-white text-xs font-semibold cursor-pointer"
                  >
                    Lacak Status Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitResult(null)}
                    className="px-6 py-2.5 rounded-full border border-zinc-300 text-xs font-semibold cursor-pointer"
                  >
                    Daftar Peserta Lain
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="p-5 sm:p-8 bg-[#F7F5F0] rounded-2xl border border-zinc-200 space-y-5"
              >
                <h2 className="font-display font-extrabold text-2xl uppercase">
                  DATA CALON MAHASISWA
                </h2>

                {submitError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      Gelombang Pendaftaran *
                    </label>
                    <select
                      required
                      value={periodId}
                      onChange={(e) => setPeriodId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                    >
                      {periods.length === 0 ? (
                        <option value="">Gelombang aktif belum tersedia / API offline</option>
                      ) : (
                        periods.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.namaGelombang} ({p.jalur.toUpperCase()}) — Rp{' '}
                            {Number(p.biayaPendaftaran).toLocaleString('id-ID')}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      Program Studi Pilihan *
                    </label>
                    <select
                      required
                      value={prodiId}
                      onChange={(e) => setProdiId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                    >
                      {prodis.length === 0 ? (
                        ACADEMIC_PROGRAMS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.degree} {p.name} ({p.accreditation})
                          </option>
                        ))
                      ) : (
                        prodis.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.jenjang} {p.namaProdi} ({p.kodeProdi})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      Nama Lengkap (Sesuai Ijazah/KTP) *
                    </label>
                    <input
                      required
                      value={namaLengkap}
                      onChange={(e) => setNamaLengkap(e.target.value)}
                      placeholder="Contoh: Aulia Rahman"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      NIK (16 Digit) *
                    </label>
                    <input
                      required
                      minLength={16}
                      maxLength={16}
                      value={nik}
                      onChange={(e) => setNik(e.target.value)}
                      placeholder="1371xxxxxxxxxxxx"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      Email Aktif *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      No. WhatsApp *
                    </label>
                    <input
                      required
                      value={noHp}
                      onChange={(e) => setNoHp(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      Asal Sekolah / Instansi *
                    </label>
                    <input
                      required
                      value={asalSekolah}
                      onChange={(e) => setAsalSekolah(e.target.value)}
                      placeholder="SMAN 1 Padang"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      Kode Referral (NIM Mahasiswa / Partner, Opsional)
                    </label>
                    <input
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value)}
                      placeholder="Contoh: 202401001"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                      Program Studi Pilihan 2 (Opsional)
                    </label>
                    <select
                      value={prodi2Id}
                      onChange={(e) => setProdi2Id(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                    >
                      <option value="">-- Tidak memilih pilihan 2 --</option>
                      {prodis
                        .filter((p) => p.id !== prodiId)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.jenjang} {p.namaProdi} ({p.kodeProdi})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-zinc-300 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isRpl}
                        onChange={(e) => setIsRpl(e.target.checked)}
                      />
                      Jalur RPL / Alih Kredit (Model UT)
                    </label>
                  </div>
                </div>

                {isRpl && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={asalPt}
                      onChange={(e) => setAsalPt(e.target.value)}
                      placeholder="Perguruan Tinggi Asal (untuk RPL)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
                    />
                    <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-dashed border-zinc-300 cursor-pointer text-xs">
                      <FileUp className="w-4 h-4 text-[#1D4ED8]" />
                      <span>{transkripRplUrl ? 'Transkrip RPL terunggah' : 'Upload Transkrip RPL (PDF)'}</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={(e) => void handleUploadBerkas(e.target.files?.[0], 'rpl')}
                      />
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-dashed border-zinc-300 cursor-pointer hover:bg-zinc-50 text-xs">
                    <FileUp className="w-4 h-4 text-[#1D4ED8]" />
                    <span>{ijazahUrl ? 'Ijazah/SKL terunggah' : 'Upload Ijazah / SKL (PDF/JPG)'}</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => void handleUploadBerkas(e.target.files?.[0], 'ijazah')}
                    />
                  </label>
                  <label className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-dashed border-zinc-300 cursor-pointer hover:bg-zinc-50 text-xs">
                    <FileUp className="w-4 h-4 text-[#1D4ED8]" />
                    <span>{pasFotoUrl ? 'Pas Foto terunggah' : 'Upload Pas Foto (JPG/PNG)'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => void handleUploadBerkas(e.target.files?.[0], 'foto')}
                    />
                  </label>
                </div>

                <div>
                  <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                    Upload Scan KTP / Identitas (PDF/JPG/PNG, Opsional)
                  </label>
                  <label className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-dashed border-zinc-300 cursor-pointer hover:bg-zinc-50 text-xs">
                    <FileUp className="w-4 h-4 text-[#1D4ED8]" />
                    <span>
                      {uploading
                        ? 'Mengunggah & memvalidasi berkas...'
                        : berkasUrl
                          ? `Berkas terunggah (${berkasUrl})`
                          : 'Pilih file PDF / gambar untuk diunggah'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg"
                      className="hidden"
                      onChange={(e) => void handleUploadBerkas(e.target.files?.[0])}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !periodId || !prodiId}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#18181B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Memproses...' : 'Kirim Pendaftaran PMB'}
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </form>
            )
          ) : (
            <div className="p-8 bg-[#F7F5F0] rounded-2xl border border-zinc-200 space-y-6">
              <h2 className="font-display font-extrabold text-2xl uppercase">
                LACAK STATUS PENDAFTARAN &amp; KELULUSAN
              </h2>
              <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
                <input
                  required
                  value={trackNo}
                  onChange={(e) => setTrackNo(e.target.value)}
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
                    <span className="font-mono text-xs font-bold text-[#1D4ED8]">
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
          )}
        </div>

        {/* Sidebar Alur PMB */}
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
      </section>
    </div>
  );
}
