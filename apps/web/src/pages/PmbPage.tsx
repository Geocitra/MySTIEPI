import { RegisterPmbApplicantSchema } from '@mystiepi/shared';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { PaymentModal, type PaymentModalData } from '../components/billing/PaymentModal';
import {
  PmbHeroHeader,
  PmbRegistrationSuccessCard,
  PmbTrackPanel,
  PmbWorkflowSidebar,
  type PmbSubmitResultSummary,
} from '../components/pmb/PmbSecondarySections';
import { PmbUploadsFields } from '../components/pmb/PmbUploadsFields';
import {
  getAccessToken,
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
  const [prodiLoadError, setProdiLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<PmbSubmitResultSummary | null>(null);
  const [activePayment, setActivePayment] = useState<PaymentModalData | null>(null);

  // Track state
  const [trackNo, setTrackNo] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackResult, setTrackResult] = useState<PmbTrackResult | null>(null);

  useEffect(() => {
    void Promise.all([publicApi.listPmbPeriods(), publicApi.listProdi()])
      .then(([pRes, prRes]) => {
        if (pRes?.data?.length) {
          setPeriods(pRes.data);
          setPeriodId(pRes.data[0].id);
        }
        if (prRes?.data?.length) {
          setProdis(prRes.data);
          setProdiId(prRes.data[0].id);
          setProdiLoadError(null);
        } else {
          setProdiLoadError('Daftar Program Studi dari server belum tersedia. Silakan muat ulang halaman.');
        }
      })
      .catch(() => {
        setProdiLoadError('Gagal terhubung ke server untuk memuat Program Studi aktif.');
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
      const tx = res.data.transaction;
      const redirectUrl = tx.midtransPayloadJson?.redirect_url ?? null;
      const nextResult = {
        noPendaftaran: res.data.applicant.noPendaftaran,
        transactionId: tx.id,
        orderId: tx.orderId,
        amount: tx.amount,
        status: tx.status,
        redirectUrl,
      };
      setSubmitResult(nextResult);
      if (Number(tx.amount) > 0 && tx.status !== 'settlement') {
        setActivePayment({
          transactionId: tx.id,
          orderId: tx.orderId,
          itemName: `Pendaftaran PMB (${res.data.applicant.noPendaftaran})`,
          amount: tx.amount,
          redirectUrl,
          sandboxEnabled: Boolean(getAccessToken()) && import.meta.env.DEV,
        });
      }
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
      <PmbHeroHeader tab={tab} onChangeTab={setTab} />

      <section className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8">
          {tab === 'daftar' ? (
            submitResult ? (
              <PmbRegistrationSuccessCard
                submitResult={submitResult}
                onPayNow={() =>
                  setActivePayment({
                    transactionId: submitResult.transactionId,
                    orderId: submitResult.orderId,
                    itemName: `Pendaftaran PMB (${submitResult.noPendaftaran})`,
                    amount: submitResult.amount,
                    redirectUrl: submitResult.redirectUrl ?? null,
                    sandboxEnabled: Boolean(getAccessToken()) && import.meta.env.DEV,
                  })
                }
                onTrackNow={() => {
                  setTrackNo(submitResult.noPendaftaran);
                  setTab('lacak');
                }}
                onReset={() => setSubmitResult(null)}
              />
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
                        <option value="">-- Program Studi Belum Tersedia --</option>
                      ) : (
                        prodis.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.jenjang} {p.namaProdi} ({p.kodeProdi})
                          </option>
                        ))
                      )}
                    </select>
                    {prodiLoadError && (
                      <p className="text-[11px] text-amber-700 mt-1">{prodiLoadError}</p>
                    )}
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

                <PmbUploadsFields
                  isRpl={isRpl}
                  asalPt={asalPt}
                  onChangeAsalPt={setAsalPt}
                  transkripRplUrl={transkripRplUrl}
                  ijazahUrl={ijazahUrl}
                  pasFotoUrl={pasFotoUrl}
                  berkasUrl={berkasUrl}
                  uploading={uploading}
                  onUploadBerkas={(file, target) => void handleUploadBerkas(file, target)}
                />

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
            <PmbTrackPanel
              trackNo={trackNo}
              onChangeTrackNo={setTrackNo}
              tracking={tracking}
              trackError={trackError}
              trackResult={trackResult}
              onSubmitTrack={handleTrack}
            />
          )}
        </div>

        <PmbWorkflowSidebar />
      </section>

      <PaymentModal
        payment={activePayment}
        onClose={() => setActivePayment(null)}
        onSettled={async () => {
          if (submitResult) {
            setSubmitResult((prev) => (prev ? { ...prev, status: 'settlement' } : prev));
            setTrackNo(submitResult.noPendaftaran);
            const tracked = await publicApi.trackPmb(submitResult.noPendaftaran).catch(() => null);
            if (tracked) setTrackResult(tracked.data);
          }
        }}
      />
    </div>
  );
}
