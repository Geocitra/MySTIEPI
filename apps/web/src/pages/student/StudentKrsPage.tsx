import { EnrollKrsSchema, type StudyServiceScheme } from '@mystiepi/shared';
import { AlertTriangle, ArrowRight, BookOpen, CheckCircle2, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PaymentModal, type PaymentModalData } from '../../components/billing/PaymentModal';
import { KrsCatalogSection } from '../../components/student/KrsCatalogSection';
import { KrsWorkspaceCards } from '../../components/student/KrsWorkspaceCards';
import {
  studentApi,
  type KelasKuliahItem,
  type KrsEnrollmentItem,
  type KrsWorkspaceMeta,
  type StudentBillingSummary,
} from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

export function StudentKrsPage() {
  const navigate = useNavigate();
  const [kelasList, setKelasList] = useState<KelasKuliahItem[]>([]);
  const [myKrs, setMyKrs] = useState<KrsEnrollmentItem[]>([]);
  const [billing, setBilling] = useState<StudentBillingSummary | null>(null);
  const [workspace, setWorkspace] = useState<KrsWorkspaceMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [droppingId, setDroppingId] = useState<string | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [generatingBilling, setGeneratingBilling] = useState(false);
  const [activePayment, setActivePayment] = useState<PaymentModalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [kRes, mRes, bRes, wRes] = await Promise.all([
        studentApi.listKelas(),
        studentApi.getMyKrs(),
        studentApi.getStudentBillingSummary().catch(() => null),
        studentApi.getKrsWorkspace().catch(() => null),
      ]);
      setKelasList(kRes.data);
      setMyKrs(mRes.data);
      setBilling(bRes ? bRes.data : null);
      setWorkspace(wRes ? wRes.data : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data KRS & kelas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const enrolledMap = new Map(myKrs.map((e) => [e.kelas.id, e]));
  const activeKrsItems = myKrs.filter((e) => e.status !== 'dropped');
  const activeExamSlots = new Set(
    activeKrsItems
      .map((e) => e.kelas.mataKuliah.kodeWaktuUjian?.trim().toUpperCase())
      .filter((s): s is string => Boolean(s))
  );
  const maxSks = workspace?.sks_breakdown.maks_sks ?? 24;
  const totalActiveSks = activeKrsItems.reduce(
    (sum, e) => sum + (e.kelas.mataKuliah.sks ?? 0),
    0
  );
  const pendingTuitionBills = (billing?.transactions ?? []).filter(
    (tx) => tx.itemType === 'TUITION' && tx.status === 'pending'
  );
  const hasOverdueTuition = pendingTuitionBills.some(
    (tx) => tx.dueDate && new Date(tx.dueDate).getTime() < Date.now()
  );

  const handleEnroll = async (k: KelasKuliahItem) => {
    const jenisPengambilan =
      k.riwayat_nilai_mk?.status === 'MENGULANG'
        ? 'ULANG'
        : workspace?.preferences.skema_layanan.startsWith('SIPAS')
          ? 'PAKET'
          : 'REGULER';
    const parsed = validateWithSchema(EnrollKrsSchema, {
      kelas_id: k.id,
      jenis_pengambilan: jenisPengambilan,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setEnrollingId(k.id);
    setError(null);
    setFeedback(null);
    try {
      await studentApi.enrollKrs(parsed.data);
      setFeedback('Berhasil mengambil kelas ke KRS Anda.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendaftar kelas KRS');
    } finally {
      setEnrollingId(null);
    }
  };

  const handleSavePreferences = async (payload: {
    wilayah_ujian: string;
    skema_ujian: 'Objektif' | 'Uraian / THE' | 'Campuran';
    skema_layanan?: StudyServiceScheme;
  }) => {
    setSavingPrefs(true);
    setError(null);
    setFeedback(null);
    try {
      await studentApi.updateKrsPreferences(payload);
      setFeedback('Preferensi Wilayah Ujian & Skema Ujian berhasil disimpan.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan preferensi KRS');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleGenerateBilling = async () => {
    setGeneratingBilling(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await studentApi.generateKrsBilling();
      const tx = res.data.transaction;
      setFeedback(
        res.data.idempotent
          ? `Billing Registrasi aktif (${tx.orderId}) siap dibayarkan.`
          : `Billing Registrasi ${tx.orderId} berhasil diterbitkan.`
      );
      setActivePayment({
        transactionId: tx.id,
        orderId: tx.orderId,
        amount: Number(tx.amount),
        itemName: tx.billingTitle ?? `Registrasi KRS (${tx.orderId})`,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menerbitkan Billing Registrasi');
    } finally {
      setGeneratingBilling(false);
    }
  };

  const handleActivateTuton = async (enrollmentId: string, kelasId: string) => {
    setActivatingId(enrollmentId);
    setError(null);
    setFeedback(null);
    try {
      await studentApi.activateTuton(enrollmentId);
      setFeedback('Tutorial Online (Tuton) berhasil diaktivasi. Mengarahkan ke ruang kelas...');
      navigate(`/elearning/kelas/${kelasId}/sesi`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktivasi Tuton');
    } finally {
      setActivatingId(null);
    }
  };

  const handleDropDraft = async (enrollmentId: string) => {
    setDroppingId(enrollmentId);
    setError(null);
    setFeedback(null);
    try {
      await studentApi.dropDraftKrs(enrollmentId);
      setFeedback('KRS berstatus draft berhasil dibatalkan.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membatalkan KRS draft');
    } finally {
      setDroppingId(null);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            KRS &amp; Kelas Perkuliahan Saya
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Kelola Kartu Rencana Studi (KRS) dan masuk ke ruang kelas LMS untuk materi, presensi,
            tugas, diskusi, serta ujian.
          </p>
        </div>
        <div className="px-4 py-2 rounded-full bg-blue-50 border border-blue-200 font-mono text-xs font-bold text-[#1D4ED8]">
          Kuota SKS: {totalActiveSks} / {maxSks} SKS
        </div>
      </div>

      {workspace && (
        <KrsWorkspaceCards
          workspace={workspace}
          savingPrefs={savingPrefs}
          generatingBilling={generatingBilling}
          onSavePreferences={handleSavePreferences}
          onGenerateBilling={handleGenerateBilling}
          onOpenPayment={setActivePayment}
        />
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {feedback}
        </div>
      )}

      {pendingTuitionBills.length > 0 && (
        <div
          className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
            hasOverdueTuition
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold uppercase font-mono text-[11px]">
                {hasOverdueTuition
                  ? 'Tagihan SPP Jatuh Tempo — Persetujuan KRS Diblokir'
                  : 'Tagihan SPP Semester Menunggu Pembayaran'}
              </div>
              <p className="mt-0.5">
                Anda memiliki {pendingTuitionBills.length} tagihan SPP berstatus pending.{' '}
                {hasOverdueTuition
                  ? 'Segera lunasi agar Dosen PA dapat menyetujui KRS Anda.'
                  : 'Selesaikan pembayaran sebelum tanggal jatuh tempo pada halaman Billing.'}
              </p>
            </div>
          </div>
          <Link
            to="/dashboard/billing"
            className={`px-4 py-2 rounded-full font-mono text-[10px] font-bold uppercase text-white shrink-0 ${
              hasOverdueTuition ? 'bg-red-700 hover:bg-red-800' : 'bg-amber-800 hover:bg-amber-900'
            }`}
          >
            Bayar SPP di Billing
          </Link>
        </div>
      )}

      {/* Kelas Terdaftar */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#DC171F]" />
          <h2 className="font-display font-extrabold text-lg uppercase">Kelas Aktif di KRS Saya</h2>
        </div>

        {loading ? (
          <div className="p-6 rounded-2xl bg-[#F7F5F0] text-xs text-zinc-500">
            Memuat KRS...
          </div>
        ) : myKrs.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#F7F5F0] border border-zinc-200 text-sm text-zinc-600">
            Belum ada kelas yang diambil di KRS. Pilih kelas dari katalog di bawah.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myKrs.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F5F0] text-[#18181B]">
                      {item.kelas.mataKuliah.kodeMk} • Kelas {item.kelas.namaKelas}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        item.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : item.status === 'dropped'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.status === 'approved'
                        ? 'Disetujui'
                        : item.status === 'dropped'
                          ? 'Dibatalkan'
                          : 'Menunggu PA'}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#18181B]">
                    {item.kelas.mataKuliah.namaMk}
                  </h3>
                  <p className="text-xs text-zinc-600">
                    {item.kelas.mataKuliah.kodeMk} • {item.kelas.mataKuliah.sks} SKS • Dosen:{' '}
                    {item.kelas.dosen.user.namaLengkap}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.jenisPengambilan && (
                      <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                        {item.jenisPengambilan}
                      </span>
                    )}
                    {item.kelas.mataKuliah.kodeWaktuUjian && (
                      <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        Waktu Ujian {item.kelas.mataKuliah.kodeWaktuUjian}
                      </span>
                    )}
                    {item.registrationTx && (
                      <span className="font-mono text-[10px] text-zinc-500">
                        Billing: {item.registrationTx.orderId} ({item.registrationTx.status})
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-zinc-500">
                    {item.kelas.hari ? `${item.kelas.hari}` : 'Jadwal Fleksibel'}{' '}
                    {item.kelas.jamMulai && item.kelas.jamSelesai
                      ? `(${item.kelas.jamMulai}–${item.kelas.jamSelesai})`
                      : ''}{' '}
                    • {item.kelas.metodePembelajaran || 'Tuweb / Tuton'} •{' '}
                    {item.kelas.lokasi || 'LMS MySTIEPI'}
                  </p>
                  {item.riwayat_nilai_mk && item.riwayat_nilai_mk.status !== 'BELUM_DITEMPUH' && (
                    <span
                      className={`inline-block font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        item.riwayat_nilai_mk.status === 'SUDAH_LULUS'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {item.riwayat_nilai_mk.status === 'SUDAH_LULUS'
                        ? `Sudah Lulus (Nilai ${item.riwayat_nilai_mk.nilai_huruf ?? '-'})`
                        : `Mengulang (Nilai ${item.riwayat_nilai_mk.nilai_huruf ?? '-'})`}
                    </span>
                  )}
                </div>

                {item.status === 'approved' ? (
                  item.tutonActivatedAt ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold uppercase border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Tuton Aktif
                      </span>
                      <Link
                        to={`/elearning/kelas/${item.kelas.id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800"
                      >
                        <span>Masuk Kelas LMS</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        Wajib aktivasi Tutorial Online (Tuton) terlebih dahulu sebelum mengakses
                        materi, sesi, dan tugas kelas.
                      </p>
                      <button
                        type="button"
                        disabled={activatingId === item.id}
                        onClick={() => void handleActivateTuton(item.id, item.kelas.id)}
                        className="w-full px-4 py-2.5 rounded-full bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                      >
                        {activatingId === item.id
                          ? 'Mengaktivasi Tuton...'
                          : 'Aktivasi Tuton & Masuk Kelas'}
                      </button>
                    </div>
                  )
                ) : item.status === 'draft' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono text-amber-700">
                      Menunggu Pembayaran Billing / PA
                    </span>
                    {workspace?.preferences.skema_layanan !== 'REGULER_NON_PAKET' &&
                    item.jenisPengambilan === 'PAKET' ? (
                      <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-600">
                        Paket SIPAS (Terkunci)
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={droppingId === item.id}
                        onClick={() => void handleDropDraft(item.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-mono text-[10px] font-bold uppercase disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        {droppingId === item.id ? 'Batal...' : 'Batalkan Draft'}
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="text-xs font-mono text-zinc-500">
                    Dibatalkan (dropped)
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <KrsCatalogSection
        kelasList={kelasList}
        enrolledMap={enrolledMap}
        activeExamSlots={activeExamSlots}
        enrollingId={enrollingId}
        onEnroll={(k) => void handleEnroll(k)}
      />

      <PaymentModal
        payment={activePayment}
        onClose={() => setActivePayment(null)}
        onSettled={loadData}
      />
    </section>
  );
}
