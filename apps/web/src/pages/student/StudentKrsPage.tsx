import { EnrollKrsSchema, type StudyServiceScheme } from '@mystiepi/shared';
import { AlertTriangle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PaymentModal, type PaymentModalData } from '../../components/billing/PaymentModal';
import { KrsCatalogSection } from '../../components/student/KrsCatalogSection';
import { KrsEnrolledGrid } from '../../components/student/KrsEnrolledGrid';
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
  const [confirmDropId, setConfirmDropId] = useState<string | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [generatingBilling, setGeneratingBilling] = useState(false);
  const [activePayment, setActivePayment] = useState<PaymentModalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const warnings: string[] = [];
      const [kRes, mRes, bRes, wRes] = await Promise.all([
        studentApi.listKelas(),
        studentApi.getMyKrs(),
        studentApi.getStudentBillingSummary().catch((err: unknown) => {
          warnings.push(err instanceof Error ? err.message : 'Ringkasan tagihan gagal dimuat');
          return null;
        }),
        studentApi.getKrsWorkspace().catch((err: unknown) => {
          warnings.push(err instanceof Error ? err.message : 'Preferensi KRS gagal dimuat');
          return null;
        }),
      ]);
      setKelasList(kRes.data);
      setMyKrs(mRes.data);
      setBilling(bRes ? bRes.data : null);
      setWorkspace(wRes ? wRes.data : null);
      if (warnings.length > 0) {
        setError(`Sebagian data pendukung belum dapat dimuat: ${warnings.join(' • ')}`);
      }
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
    setConfirmDropId(null);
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
        <div data-tour="krs-workspace">
          <KrsWorkspaceCards
            workspace={workspace}
            savingPrefs={savingPrefs}
            generatingBilling={generatingBilling}
            onSavePreferences={handleSavePreferences}
            onGenerateBilling={handleGenerateBilling}
            onOpenPayment={setActivePayment}
          />
        </div>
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

      <div data-tour="krs-enrolled">
        <KrsEnrolledGrid
          myKrs={myKrs}
          loading={loading}
          workspace={workspace}
          activatingId={activatingId}
          droppingId={droppingId}
          confirmDropId={confirmDropId}
          setConfirmDropId={setConfirmDropId}
          onActivateTuton={(enrollmentId, kelasId) => void handleActivateTuton(enrollmentId, kelasId)}
          onDropDraft={(enrollmentId) => void handleDropDraft(enrollmentId)}
        />
      </div>

      <div data-tour="krs-catalog">
        <KrsCatalogSection
          kelasList={kelasList}
          enrolledMap={enrolledMap}
          activeExamSlots={activeExamSlots}
          enrollingId={enrollingId}
          onEnroll={(k) => void handleEnroll(k)}
        />
      </div>

      <PaymentModal
        payment={activePayment}
        onClose={() => setActivePayment(null)}
        onSettled={loadData}
      />
    </section>
  );
}
