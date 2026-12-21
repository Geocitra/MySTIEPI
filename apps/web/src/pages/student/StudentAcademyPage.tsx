import {
  SubmitPraAsesmenSchema,
  type ProgramKind,
  type TrainingDeliveryMode,
} from '@mystiepi/shared';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PaymentModal, type PaymentModalData } from '../../components/billing/PaymentModal';
import { StudentAcademyCatalogGrid } from '../../components/student/StudentAcademyCatalogGrid';
import {
  StudentAcademyAssetsBanner,
  StudentAcademyCertificatesSection,
} from '../../components/student/StudentAcademyCertificatesSection';
import { StudentAcademyEnrollmentsSection } from '../../components/student/StudentAcademyEnrollmentsSection';
import { useOptionalAuth } from '../../context/AuthContext';
import type { SkemaSertifikasiItem } from '../../lib/api';
import {
  studentApi,
  type FourAssetsSummary,
  type MyCertificateItem,
  type MyEnrollmentItem,
} from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

export function StudentAcademyPage() {
  const auth = useOptionalAuth();
  const isMahasiswa = !auth?.user || auth.user.primary_role === 'mahasiswa';
  const [programTab, setProgramTab] = useState<ProgramKind | 'MY_ENROLLMENTS'>('PELATIHAN');
  const [modeFilter, setModeFilter] = useState<'ALL' | TrainingDeliveryMode>('ALL');
  const [enrollmentFilter, setEnrollmentFilter] = useState<
    'ALL' | 'ACTIVE' | 'PENDING_PAYMENT' | 'CLOSED'
  >('ALL');
  const [skemas, setSkemas] = useState<SkemaSertifikasiItem[]>([]);
  const [fourAssets, setFourAssets] = useState<FourAssetsSummary | null>(null);
  const [certificates, setCertificates] = useState<MyCertificateItem[]>([]);
  const [enrollments, setEnrollments] = useState<MyEnrollmentItem[]>([]);
  const [referralCode, setReferralCode] = useState('');
  const [praPortfolio, setPraPortfolio] = useState<Record<string, string>>({});
  const [praNotes, setPraNotes] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [busySkemaId, setBusySkemaId] = useState<string | null>(null);
  const [activePayment, setActivePayment] = useState<PaymentModalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const warnings: string[] = [];
      const [sRes, cRes, eRes, fRes] = await Promise.all([
        studentApi.listSkemas(),
        studentApi.listMyCertificates(),
        studentApi.listMyEnrollments().catch((err: unknown) => {
          warnings.push(err instanceof Error ? err.message : 'Daftar pendaftaran gagal dimuat');
          return { data: [] as MyEnrollmentItem[] };
        }),
        isMahasiswa ? studentApi.getFourAssetsMe() : Promise.resolve(null),
      ]);
      setSkemas(sRes.data);
      setCertificates(cRes.data);
      setEnrollments(eRes.data);
      if (fRes) setFourAssets(fRes.data);
      if (warnings.length > 0) {
        setError(`Sebagian data Academy belum dapat dimuat: ${warnings.join(' • ')}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data STIEPI Academy & LSP');
    } finally {
      setLoading(false);
    }
  }, [isMahasiswa]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeSkemaIdSet = new Set(
    certificates.filter((c) => c.status === 'active').map((c) => c.skemaId).filter(Boolean)
  );
  const skemaNameMap = new Map(skemas.map((s) => [s.id, s.namaSkema]));

  const filteredSkemas = skemas.filter((s) => {
    if (s.programKind !== programTab) return false;
    if (programTab === 'PELATIHAN' && modeFilter !== 'ALL' && s.deliveryMode !== modeFilter) {
      return false;
    }
    return true;
  });

  const nowMs = Date.now();
  const certBySkemaMap = new Map(
    certificates.filter((c) => c.status === 'active' && c.skemaId).map((c) => [c.skemaId!, c])
  );

  const filteredEnrollments = enrollments.filter((enr) => {
    const isClosed = Boolean(
      enr.skema.jadwalSelesai && new Date(enr.skema.jadwalSelesai).getTime() < nowMs
    );
    const hasCert = certBySkemaMap.has(enr.skemaId);
    if (enrollmentFilter === 'ACTIVE') return enr.status === 'active' && !isClosed && !hasCert;
    if (enrollmentFilter === 'PENDING_PAYMENT') return enr.status === 'pending_payment';
    if (enrollmentFilter === 'CLOSED') return isClosed || hasCert || enr.status === 'cancelled';
    return true;
  });

  const handleEnrollOrCheckout = async (skema: SkemaSertifikasiItem) => {
    setBusySkemaId(skema.id);
    setError(null);
    setNotice(null);
    try {
      const biayaNum = Number(skema.biaya);
      if (biayaNum > 0) {
        const res = await studentApi.checkoutPaidSkema(skema.id, referralCode);
        setNotice(
          `Invoice pembayaran dibuat (${res.data.transaction.orderId}) sebesar Rp ${Number(
            res.data.transaction.amount
          ).toLocaleString('id-ID')}.`
        );
        setActivePayment({
          transactionId: res.data.transaction.id,
          orderId: res.data.transaction.orderId,
          itemName: skema.namaSkema,
          amount: res.data.transaction.amount,
          redirectUrl: res.data.payment?.redirect_url,
          sandboxEnabled: res.data.payment?.sandbox_enabled,
        });
      } else {
        await studentApi.enrollFreeSkema(skema.id, referralCode);
        setNotice(`Berhasil mendaftar ke program "${skema.namaSkema}".`);
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pendaftaran program gagal');
    } finally {
      setBusySkemaId(null);
    }
  };

  const handleSubmitPraAsesmen = async (e: FormEvent, enrollmentId: string) => {
    e.preventDefault();
    const parsed = validateWithSchema(SubmitPraAsesmenSchema, {
      portfolio_url: praPortfolio[enrollmentId] ?? '',
      self_assessment_notes: praNotes[enrollmentId] ?? '',
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setBusySkemaId(enrollmentId);
    setError(null);
    setNotice(null);
    try {
      await studentApi.submitPraAsesmen(enrollmentId, parsed.data);
      setNotice('Berkas pra-asesmen APL-01/APL-02 berhasil diajukan ke Asesor LSP.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengajukan pra-asesmen');
    } finally {
      setBusySkemaId(null);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            Lembaga Pelatihan &amp; Sertifikasi LSP
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Alur resmi mahasiswa STIEPI: selesaikan <strong>Pelatihan (Online/Offline)</strong>{' '}
            terlebih dahulu sebelum mengikuti <strong>Uji Kompetensi Sertifikasi LSP</strong>.
          </p>
        </div>
      </div>

      {fourAssets && <StudentAcademyAssetsBanner fourAssets={fourAssets} />}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {/* Program Tabs + Delivery Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setProgramTab('PELATIHAN')}
            className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
              programTab === 'PELATIHAN'
                ? 'bg-[#18181B] text-white'
                : 'bg-[#F7F5F0] text-zinc-700'
            }`}
          >
            1. Lembaga Pelatihan (Online / Offline)
          </button>
          <button
            type="button"
            onClick={() => setProgramTab('SERTIFIKASI_LSP')}
            className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
              programTab === 'SERTIFIKASI_LSP'
                ? 'bg-[#DC171F] text-white'
                : 'bg-[#F7F5F0] text-zinc-700'
            }`}
          >
            2. Sertifikasi LSP (Uji Kompetensi)
          </button>
          <button
            type="button"
            onClick={() => setProgramTab('MY_ENROLLMENTS')}
            className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
              programTab === 'MY_ENROLLMENTS'
                ? 'bg-emerald-700 text-white'
                : 'bg-[#F7F5F0] text-zinc-700'
            }`}
          >
            3. Program Saya ({enrollments.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {programTab === 'PELATIHAN' &&
            ([
              { key: 'ALL', label: 'Semua Mode' },
              { key: 'ONLINE', label: 'Online' },
              { key: 'OFFLINE', label: 'Tatap Muka' },
              { key: 'BLENDED', label: 'Hybrid / Blended' },
            ] as const).map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setModeFilter(m.key)}
                className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  modeFilter === m.key ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-600'
                }`}
              >
                {m.label}
              </button>
            ))}
          {programTab === 'MY_ENROLLMENTS' &&
            ([
              { key: 'ALL', label: 'Semua' },
              { key: 'ACTIVE', label: 'Aktif / Berjalan' },
              { key: 'PENDING_PAYMENT', label: 'Menunggu Bayar' },
              { key: 'CLOSED', label: 'Selesai / Tutup' },
            ] as const).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setEnrollmentFilter(f.key)}
                className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  enrollmentFilter === f.key
                    ? 'bg-emerald-700 text-white'
                    : 'bg-[#F7F5F0] text-zinc-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          {programTab !== 'MY_ENROLLMENTS' && (
            <input
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              placeholder="Kode referral (opsional)"
              className="px-3 py-1.5 rounded-full bg-[#F7F5F0] border border-zinc-300 text-xs font-mono"
            />
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center font-mono text-xs text-zinc-500">
          Memuat katalog program...
        </div>
      ) : programTab !== 'MY_ENROLLMENTS' ? (
        <StudentAcademyCatalogGrid
          skemas={filteredSkemas}
          enrollments={enrollments}
          skemaNameMap={skemaNameMap}
          activeSkemaIdSet={activeSkemaIdSet}
          nowMs={nowMs}
          busySkemaId={busySkemaId}
          isMahasiswa={isMahasiswa}
          onResumePayment={(existingEnrollment, namaSkema) =>
            setActivePayment({
              transactionId: existingEnrollment.transaction!.id,
              orderId: existingEnrollment.transaction!.orderId,
              itemName: namaSkema,
              amount: existingEnrollment.transaction!.amount,
              redirectUrl: existingEnrollment.transaction!.midtransPayloadJson?.redirect_url,
            })
          }
          onEnrollOrCheckout={(s) => void handleEnrollOrCheckout(s)}
        />
      ) : null}

      {(enrollments.length > 0 || programTab === 'MY_ENROLLMENTS') && (
        <StudentAcademyEnrollmentsSection
          enrollments={filteredEnrollments}
          certBySkemaMap={certBySkemaMap}
          nowMs={nowMs}
          busySkemaId={busySkemaId}
          praPortfolio={praPortfolio}
          setPraPortfolio={setPraPortfolio}
          praNotes={praNotes}
          setPraNotes={setPraNotes}
          onPayEnrollment={(enr) => {
            if (enr.transaction) {
              setActivePayment({
                transactionId: enr.transaction.id,
                orderId: enr.transaction.orderId,
                itemName: enr.skema.namaSkema,
                amount: enr.transaction.amount,
                redirectUrl: enr.transaction.midtransPayloadJson?.redirect_url,
              });
            } else {
              void handleEnrollOrCheckout(enr.skema);
            }
          }}
          onSubmitPraAsesmen={(e, enrollmentId) => void handleSubmitPraAsesmen(e, enrollmentId)}
        />
      )}

      <StudentAcademyCertificatesSection certificates={certificates} />
      <PaymentModal
        payment={activePayment}
        onClose={() => setActivePayment(null)}
        onSettled={loadData}
      />
    </section>
  );
}
