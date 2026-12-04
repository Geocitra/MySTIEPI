import {
  SubmitPraAsesmenSchema,
  type ProgramKind,
  type TrainingDeliveryMode,
} from '@mystiepi/shared';
import {
  ArrowUpRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PaymentModal, type PaymentModalData } from '../../components/billing/PaymentModal';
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
      const [sRes, cRes, eRes, fRes] = await Promise.all([
        studentApi.listSkemas(),
        studentApi.listMyCertificates(),
        studentApi.listMyEnrollments().catch(() => ({ data: [] as MyEnrollmentItem[] })),
        isMahasiswa ? studentApi.getFourAssetsMe() : Promise.resolve(null),
      ]);
      setSkemas(sRes.data);
      setCertificates(cRes.data);
      setEnrollments(eRes.data);
      if (fRes) setFourAssets(fRes.data);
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

      {/* Four Future Assets Summary */}
      {fourAssets && (
        <div className="bg-[#18181B] text-white rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <span className="font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-white/10">
              ASSET 1 // GELAR AKADEMIK
            </span>
            <div className="font-display font-extrabold text-2xl">
              IPK {fourAssets.asset_1_academic_degree.ipk.toFixed(2)} •{' '}
              {fourAssets.asset_1_academic_degree.total_sks_lulus} SKS Lulus
            </div>
          </div>
          <div className="space-y-2">
            <span className="font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-[#1D4ED8]">
              ASSET 2 // SERTIFIKAT KOMPETENSI (SYARAT WISUDA)
            </span>
            <div className="font-display font-extrabold text-2xl">
              {fourAssets.asset_2_professional_credentials.earned_count} /{' '}
              {fourAssets.asset_2_professional_credentials.required_minimum} Sertifikat Aktif
            </div>
            <p className="text-xs text-zinc-300">
              {fourAssets.asset_2_professional_credentials.is_graduation_requirement_met
                ? 'Syarat sertifikat kelulusan sudah terpenuhi.'
                : 'Selesaikan pelatihan dan sertifikasi LSP untuk memenuhi syarat kelulusan.'}
            </p>
          </div>
        </div>
      )}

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
                ? 'bg-[#1D4ED8] text-white'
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
            (['ALL', 'ONLINE', 'OFFLINE', 'BLENDED'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  modeFilter === m ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-600'
                }`}
              >
                {m}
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSkemas.map((s) => {
            const prereqName = s.prerequisiteSkemaId
              ? skemaNameMap.get(s.prerequisiteSkemaId)
              : null;
            const prereqMissing =
              Boolean(s.prerequisiteSkemaId) && !activeSkemaIdSet.has(s.prerequisiteSkemaId!);
            const existingEnrollment = enrollments.find((e) => e.skemaId === s.id);
            const isClosed = Boolean(
              s.jadwalSelesai && new Date(s.jadwalSelesai).getTime() < nowMs
            );

            return (
              <div
                key={s.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#F7F5F0]">
                      {s.kodeSkema}
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8]">
                      {s.deliveryMode}
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                      {s.targetAudience}
                    </span>
                    {isClosed && (
                      <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-700">
                        DITUTUP
                      </span>
                    )}
                    {existingEnrollment && (
                      <span
                        className={`font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                          existingEnrollment.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {existingEnrollment.status === 'active'
                          ? 'TERDAFTAR'
                          : 'MENUNGGU BAYAR'}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display font-bold text-base text-[#18181B]">
                    {s.namaSkema}
                  </h3>
                  {s.deskripsi && (
                    <p className="text-xs text-zinc-600 line-clamp-3">{s.deskripsi}</p>
                  )}

                  <div className="space-y-1 text-[11px] text-zinc-600">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span>
                        Durasi {s.durasiMenit} menit • Passing Grade {s.passingGrade}%
                      </span>
                    </div>
                    {(s.jadwalMulai || s.jadwalSelesai) && (
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        <span>
                          {s.jadwalMulai
                            ? new Date(s.jadwalMulai).toLocaleDateString('id-ID')
                            : 'Fleksibel'}{' '}
                          –{' '}
                          {s.jadwalSelesai
                            ? new Date(s.jadwalSelesai).toLocaleDateString('id-ID')
                            : 'Terbuka'}
                        </span>
                      </div>
                    )}
                    {s.lokasiOffline && (
                      <div className="flex items-center gap-1.5 text-zinc-700">
                        <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        <span>{s.lokasiOffline}</span>
                      </div>
                    )}
                  </div>

                  {s.prerequisiteSkemaId && (
                    <div
                      className={`p-2.5 rounded-xl text-[11px] flex items-start gap-2 ${
                        prereqMissing
                          ? 'bg-amber-50 border border-amber-200 text-amber-800'
                          : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                      }`}
                    >
                      {prereqMissing ? (
                        <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>
                        Prasyarat: <strong>{prereqName ?? 'Pelatihan Terkait'}</strong>
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <div className="font-mono text-xs font-bold">
                    {Number(s.biaya) > 0
                      ? `Rp ${Number(s.biaya).toLocaleString('id-ID')}`
                      : 'GRATIS'}
                  </div>
                  {existingEnrollment?.status === 'pending_payment' ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (existingEnrollment.transaction) {
                          setActivePayment({
                            transactionId: existingEnrollment.transaction.id,
                            orderId: existingEnrollment.transaction.orderId,
                            itemName: s.namaSkema,
                            amount: existingEnrollment.transaction.amount,
                            redirectUrl:
                              existingEnrollment.transaction.midtransPayloadJson?.redirect_url,
                          });
                        } else {
                          void handleEnrollOrCheckout(s);
                        }
                      }}
                      className="px-4 py-2 rounded-full bg-amber-600 text-white font-mono text-xs font-bold uppercase hover:bg-amber-700 cursor-pointer"
                    >
                      Lanjutkan Bayar
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        busySkemaId === s.id ||
                        Boolean(existingEnrollment) ||
                        isClosed ||
                        (!isMahasiswa && s.targetAudience === 'MAHASISWA_ONLY')
                      }
                      onClick={() => void handleEnrollOrCheckout(s)}
                      className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                    >
                      {existingEnrollment
                        ? 'Sudah Terdaftar'
                        : isClosed
                          ? 'Sudah Ditutup'
                          : !isMahasiswa && s.targetAudience === 'MAHASISWA_ONLY'
                            ? 'Khusus Mahasiswa'
                            : busySkemaId === s.id
                              ? 'Proses...'
                              : Number(s.biaya) > 0
                                ? 'Daftar & Bayar'
                                : 'Daftar Program'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Program Terdaftar Saya */}
      {(enrollments.length > 0 || programTab === 'MY_ENROLLMENTS') && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#1D4ED8]" />
              <h2 className="font-display font-extrabold text-xl uppercase">
                Program Terdaftar Saya ({filteredEnrollments.length})
              </h2>
            </div>
          </div>
          {filteredEnrollments.length === 0 ? (
            <p className="text-xs text-zinc-500 bg-[#F7F5F0] rounded-2xl p-4">
              Belum ada program terdaftar pada filter ini.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEnrollments.map((enr) => {
                const isClosed = Boolean(
                  enr.skema.jadwalSelesai && new Date(enr.skema.jadwalSelesai).getTime() < nowMs
                );
                const issuedCert = certBySkemaMap.get(enr.skemaId);
                const isPaidProgram = Number(enr.skema.biaya) > 0;
                return (
                  <div
                    key={enr.id}
                    className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#F7F5F0]">
                        {enr.skema.kodeSkema} • {enr.skema.programKind} • {enr.skema.deliveryMode}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {issuedCert && (
                          <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-100 text-[#1D4ED8]">
                            SERTIFIKAT TERBIT
                          </span>
                        )}
                        {isClosed && (
                          <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-700">
                            JADWAL TUTUP
                          </span>
                        )}
                        <span
                          className={`font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                            enr.status === 'active'
                              ? 'bg-emerald-100 text-emerald-700'
                              : enr.status === 'pending_payment'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {enr.status === 'active'
                            ? isPaidProgram
                              ? 'LUNAS • AKTIF'
                              : 'AKTIF (GRATIS)'
                            : enr.status === 'pending_payment'
                              ? 'MENUNGGU PEMBAYARAN'
                              : 'DIBATALKAN'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="font-display font-bold text-sm">{enr.skema.namaSkema}</div>
                      <div className="text-[11px] text-zinc-500 mt-1 space-y-0.5">
                        <div>
                          Daftar: {new Date(enr.createdAt).toLocaleDateString('id-ID')} • Biaya:{' '}
                          {isPaidProgram
                            ? `Rp ${Number(enr.skema.biaya).toLocaleString('id-ID')}`
                            : 'GRATIS'}
                        </div>
                        {(enr.skema.jadwalMulai || enr.skema.jadwalSelesai) && (
                          <div>
                            Jadwal:{' '}
                            {enr.skema.jadwalMulai
                              ? new Date(enr.skema.jadwalMulai).toLocaleString('id-ID')
                              : 'Fleksibel'}{' '}
                            –{' '}
                            {enr.skema.jadwalSelesai
                              ? new Date(enr.skema.jadwalSelesai).toLocaleString('id-ID')
                              : 'Terbuka'}
                          </div>
                        )}
                        {enr.skema.lokasiOffline && (
                          <div>Lokasi: {enr.skema.lokasiOffline}</div>
                        )}
                      </div>
                    </div>

                    {enr.status === 'pending_payment' && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] text-amber-800">
                          <div>Selesaikan pembayaran tagihan untuk mengaktifkan program ini.</div>
                          {enr.transaction && (
                            <div className="font-mono text-[10px] font-bold mt-0.5">
                              Order ID: {enr.transaction.orderId}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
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
                          className="px-3.5 py-1.5 rounded-full bg-amber-800 text-white font-mono text-[10px] font-bold uppercase hover:bg-amber-900 shrink-0 cursor-pointer"
                        >
                          Bayar Sekarang
                        </button>
                      </div>
                    )}

                    {enr.trainingAttendance && (
                      <div className="p-2.5 rounded-xl bg-[#F7F5F0] font-mono text-[11px] text-zinc-700 space-y-0.5">
                        <div>
                          Kehadiran Pelatihan:{' '}
                          <strong className="uppercase text-[#1D4ED8]">
                            {enr.trainingAttendance.status}
                          </strong>
                        </div>
                        {enr.trainingAttendance.notes && (
                          <div className="text-[10px] text-zinc-500">
                            Catatan: {enr.trainingAttendance.notes}
                          </div>
                        )}
                      </div>
                    )}

                    {enr.status === 'active' && enr.skema.exams && enr.skema.exams.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                          Evaluasi / Uji Kompetensi ({enr.skema.exams.length})
                        </div>
                        {enr.skema.exams.map((ex) => {
                          const exStart = new Date(ex.windowStart).getTime();
                          const exEnd = new Date(ex.windowEnd).getTime();
                          const exOpen = nowMs >= exStart && nowMs <= exEnd;
                          return (
                            <div
                              key={ex.id}
                              className="p-2.5 rounded-xl border border-zinc-200 flex items-center justify-between gap-2"
                            >
                              <div>
                                <div className="font-bold text-zinc-900">{ex.judul}</div>
                                <div className="text-[10px] text-zinc-500 font-mono">
                                  {ex.jenis} • {ex.durasiMenit} mnt •{' '}
                                  {nowMs < exStart
                                    ? `Buka ${new Date(ex.windowStart).toLocaleString('id-ID')}`
                                    : `Tutup ${new Date(ex.windowEnd).toLocaleString('id-ID')}`}
                                </div>
                              </div>
                              {exOpen ? (
                                <Link
                                  to={`/dashboard/exam/${ex.id}`}
                                  className="px-3 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase shrink-0"
                                >
                                  Mulai Ujian
                                </Link>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-500 font-mono text-[10px] font-bold uppercase shrink-0">
                                  {nowMs < exStart ? 'Belum Dibuka' : 'Sudah Tutup'}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {issuedCert && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-emerald-800">
                          Sertifikat: {issuedCert.nomorSertifikat}
                        </span>
                        <Link
                          to={`/verify/${issuedCert.verificationToken}`}
                          className="font-mono text-[10px] font-bold text-[#1D4ED8] hover:underline"
                        >
                          Verify QR →
                        </Link>
                      </div>
                    )}

                    {enr.skema.programKind === 'SERTIFIKASI_LSP' && enr.status === 'active' && (
                      <div className="p-3 rounded-xl bg-[#F7F5F0] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold uppercase text-zinc-600">
                            Pra-Asesmen APL-01/02
                          </span>
                          <span className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
                            {enr.praAsesmenStatus}
                          </span>
                        </div>
                        {enr.praAsesmenNote && (
                          <div className="text-[11px] text-zinc-700">
                            Catatan Asesor: {enr.praAsesmenNote}
                          </div>
                        )}
                        {(enr.praAsesmenStatus === 'NOT_SUBMITTED' ||
                          enr.praAsesmenStatus === 'REVISION_NEEDED') && (
                          <form
                            onSubmit={(e) => void handleSubmitPraAsesmen(e, enr.id)}
                            className="space-y-2 pt-1"
                          >
                            <input
                              type="url"
                              required
                              placeholder="URL Portofolio / Dokumen APL-02..."
                              value={praPortfolio[enr.id] ?? enr.portfolioUrl ?? ''}
                              onChange={(e) =>
                                setPraPortfolio((p) => ({ ...p, [enr.id]: e.target.value }))
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300"
                            />
                            <textarea
                              required
                              rows={2}
                              placeholder="Catatan asesmen mandiri (min. 10 karakter)..."
                              value={praNotes[enr.id] ?? enr.selfAssessmentNotes ?? ''}
                              onChange={(e) =>
                                setPraNotes((p) => ({ ...p, [enr.id]: e.target.value }))
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300"
                            />
                            <button
                              type="submit"
                              disabled={busySkemaId === enr.id}
                              className="px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                            >
                              Ajukan Pra-Asesmen
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sertifikat Saya */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className="font-display font-extrabold text-xl uppercase">Sertifikat Saya</h2>
        </div>

        {certificates.length === 0 ? (
          <p className="text-xs text-zinc-500 bg-[#F7F5F0] rounded-2xl p-4">
            Belum ada sertifikat pelatihan atau LSP yang diterbitkan.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span className="font-mono text-xs font-bold">{c.nomorSertifikat}</span>
                  </div>
                  <div className="font-display font-bold text-sm">{c.skema.namaSkema}</div>
                  <div className="font-mono text-[11px] text-zinc-500">
                    {c.certificateType} • Terbit {new Date(c.issuedAt).toLocaleDateString('id-ID')}
                  </div>
                </div>
                <Link
                  to={`/verify/${c.verificationToken}`}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#F7F5F0] font-mono text-xs font-bold hover:bg-zinc-200 shrink-0"
                >
                  <span>Verify QR</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
      <PaymentModal
        payment={activePayment}
        onClose={() => setActivePayment(null)}
        onSettled={loadData}
      />
    </section>
  );
}
