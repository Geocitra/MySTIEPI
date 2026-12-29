import { CreditCard, MapPin, Receipt, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { STUDY_SERVICE_SCHEMES, type StudyServiceScheme } from '@mystiepi/shared';
import type { KrsWorkspaceMeta } from '../../lib/studentApi';
import { formatSkemaLayananLabel } from '../../lib/uiLabels';
import { InfoTooltip } from '../ui/InfoTooltip';
import type { PaymentModalData } from '../billing/PaymentModal';

const WILAYAH_UJIAN_OPTIONS = [
  '13 - UPBJJ Padang (Sumatera Barat)',
  '12 - UPBJJ Medan',
  '14 - UPBJJ Pekanbaru',
  '17 - UPBJJ Jambi',
  '21 - UPBJJ Jakarta',
  '24 - UPBJJ Bandung',
  '01 - Layanan Ujian Online Terpusat',
];

const SKEMA_UJIAN_OPTIONS = ['Objektif', 'Uraian / THE', 'Campuran'] as const;

interface KrsWorkspaceCardsProps {
  workspace: KrsWorkspaceMeta;
  savingPrefs: boolean;
  generatingBilling: boolean;
  onSavePreferences: (payload: {
    wilayah_ujian: string;
    skema_ujian: 'Objektif' | 'Uraian / THE' | 'Campuran';
    skema_layanan?: StudyServiceScheme;
  }) => Promise<void>;
  onGenerateBilling: () => Promise<void>;
  onOpenPayment: (payment: PaymentModalData) => void;
}

export function KrsWorkspaceCards({
  workspace,
  savingPrefs,
  generatingBilling,
  onSavePreferences,
  onGenerateBilling,
  onOpenPayment,
}: KrsWorkspaceCardsProps) {
  const { preferences, sks_breakdown, estimated_fee, registration_billings, tahun_akademik } =
    workspace;

  const [wilayahUjian, setWilayahUjian] = useState(preferences.wilayah_ujian ?? '');
  const [skemaUjian, setSkemaUjian] = useState<'Objektif' | 'Uraian / THE' | 'Campuran'>(
    (preferences.skema_ujian as 'Objektif' | 'Uraian / THE' | 'Campuran') ?? 'Objektif'
  );
  const [skemaLayanan, setSkemaLayanan] = useState<StudyServiceScheme>(preferences.skema_layanan);

  useEffect(() => {
    setWilayahUjian(preferences.wilayah_ujian ?? '');
    if (
      preferences.skema_ujian === 'Objektif' ||
      preferences.skema_ujian === 'Uraian / THE' ||
      preferences.skema_ujian === 'Campuran'
    ) {
      setSkemaUjian(preferences.skema_ujian);
    }
    setSkemaLayanan(preferences.skema_layanan);
  }, [preferences]);

  const latestPendingBilling = registration_billings.find((b) => b.status === 'pending') ?? null;
  const latestSettledBilling =
    registration_billings.find((b) => b.status === 'settlement') ?? null;
  const prefsReady = Boolean(preferences.wilayah_ujian && preferences.skema_ujian);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* 1. Breakdown SKS & Skema Layanan */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            <span>Informasi SKS &amp; Layanan</span>
            <InfoTooltip
              title="Skema Layanan & SKS"
              description="SIPAS adalah paket mata kuliah tetap per semester, sedangkan Non-SIPAS memungkinkan pilih mata kuliah satuan sesuai sisa batas SKS."
            />
          </span>
          <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F5F0] text-[#18181B]">
            {tahun_akademik ? tahun_akademik.nama : 'TA Belum Aktif'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#F7F5F0] p-2.5">
            <div className="font-mono text-[10px] text-zinc-500 uppercase">Maks SKS</div>
            <div className="font-display font-extrabold text-lg text-[#18181B]">
              {sks_breakdown.maks_sks}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F5F0] p-2.5">
            <div className="font-mono text-[10px] text-zinc-500 uppercase">Diambil</div>
            <div className="font-display font-extrabold text-lg text-[#DC171F]">
              {sks_breakdown.total_diambil}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F5F0] p-2.5">
            <div className="font-mono text-[10px] text-zinc-500 uppercase">Sisa SKS</div>
            <div className="font-display font-extrabold text-lg text-emerald-700">
              {sks_breakdown.sisa_sks}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-600 border-t border-zinc-100 pt-2.5">
          <span>Paket: {sks_breakdown.sks_paket}</span>
          <span>Reguler: {sks_breakdown.sks_reguler}</span>
          <span>Ulang: {sks_breakdown.sks_ulang}</span>
        </div>

        <div className="text-xs text-zinc-600">
          Skema Aktif:{' '}
          <strong className="text-[#18181B]">{formatSkemaLayananLabel(preferences.skema_layanan)}</strong>
        </div>
      </div>

      {/* 2. Lokasi & Skema Ujian ala UT */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            <MapPin className="w-3.5 h-3.5 text-[#DC171F]" /> Lokasi &amp; Skema Ujian
          </span>
          <span
            className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
              prefsReady ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {prefsReady ? 'Lengkap' : 'Wajib Diisi'}
          </span>
        </div>

        <div className="space-y-2.5">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
              Skema Layanan Studi
            </span>
            <select
              aria-label="Skema Layanan Studi"
              value={skemaLayanan}
              onChange={(e) => setSkemaLayanan(e.target.value as StudyServiceScheme)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#18181B]"
            >
              {STUDY_SERVICE_SCHEMES.map((s) => (
                <option key={s} value={s}>
                  {formatSkemaLayananLabel(s)}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
              Wilayah Ujian (UT Daerah)
            </span>
            <select
              aria-label="Wilayah Ujian"
              value={wilayahUjian}
              onChange={(e) => setWilayahUjian(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#18181B]"
            >
              <option value="">— Pilih Wilayah Ujian —</option>
              {WILAYAH_UJIAN_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
              Skema Ujian {!wilayahUjian && '(Pilih wilayah dahulu)'}
            </span>
            <select
              aria-label="Skema Ujian"
              value={skemaUjian}
              disabled={!wilayahUjian}
              onChange={(e) =>
                setSkemaUjian(e.target.value as 'Objektif' | 'Uraian / THE' | 'Campuran')
              }
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs disabled:bg-zinc-100 disabled:text-zinc-400 focus:outline-none focus:border-[#18181B]"
            >
              {SKEMA_UJIAN_OPTIONS.map((sk) => (
                <option key={sk} value={sk}>
                  {sk}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          disabled={!wilayahUjian || savingPrefs}
          onClick={() =>
            void onSavePreferences({
              wilayah_ujian: wilayahUjian,
              skema_ujian: skemaUjian,
              skema_layanan: skemaLayanan,
            })
          }
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#18181B] px-4 py-2 font-mono text-[11px] font-bold uppercase text-white hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {savingPrefs ? 'Menyimpan...' : 'Simpan Preferensi KRS'}
        </button>
      </div>

      {/* 3. Billing Registrasi KRS & Kesediaan Tuton */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <Receipt className="w-3.5 h-3.5 text-[#DC171F]" /> Billing Registrasi KRS
            </span>
            <Link
              to="/dashboard/tuton"
              className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8] hover:underline"
            >
              Update Tuton →
            </Link>
          </div>

          <div>
            <div className="font-mono text-[10px] text-zinc-500 uppercase">
              Estimasi Total Registrasi
            </div>
            <div className="font-display font-extrabold text-2xl text-[#18181B]">
              Rp {estimated_fee.toLocaleString('id-ID')}
            </div>
          </div>

          {latestPendingBilling ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs space-y-1">
              <div className="font-mono font-bold text-amber-900">
                {latestPendingBilling.orderId}
              </div>
              <div className="text-amber-800">
                Menunggu pembayaran Rp{' '}
                {Number(latestPendingBilling.amount).toLocaleString('id-ID')}
              </div>
            </div>
          ) : latestSettledBilling ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs space-y-0.5">
              <div className="font-mono font-bold text-emerald-900">
                {latestSettledBilling.orderId} — LUNAS
              </div>
              <div className="text-emerald-800">KRS semester aktif terverifikasi lunas.</div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Setelah mengambil mata kuliah dan menyimpan Wilayah/Skema Ujian, terbitkan Billing
              Registrasi untuk mengaktifkan KRS.
            </p>
          )}
        </div>

        <div className="space-y-2">
          {latestPendingBilling ? (
            <button
              type="button"
              onClick={() =>
                onOpenPayment({
                  transactionId: latestPendingBilling.id,
                  orderId: latestPendingBilling.orderId,
                  amount: Number(latestPendingBilling.amount),
                  itemName: latestPendingBilling.billingTitle ?? latestPendingBilling.orderId,
                })
              }
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#DC171F] px-4 py-2.5 font-mono text-[11px] font-bold uppercase text-white hover:bg-red-700 cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" /> Bayar Billing Sekarang
            </button>
          ) : (
            <button
              type="button"
              disabled={!prefsReady || generatingBilling || sks_breakdown.total_diambil === 0}
              onClick={() => void onGenerateBilling()}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#DC171F] px-4 py-2.5 font-mono text-[11px] font-bold uppercase text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              {generatingBilling ? 'Menerbitkan Billing...' : 'Terbitkan Billing Registrasi'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
