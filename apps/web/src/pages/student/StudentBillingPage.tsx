import { CheckCircle2, CreditCard, Receipt, Search, Wallet } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPaginationBar } from '../../components/admin/AdminPaginationBar';
import { PaymentModal, type PaymentModalData } from '../../components/billing/PaymentModal';
import { useAuth } from '../../context/AuthContext';
import { studentApi, type StudentBillingSummary } from '../../lib/studentApi';
import { formatTransactionItemType, formatTransactionStatus } from '../../lib/uiLabels';

export function StudentBillingPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<StudentBillingSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'pending' | 'settlement' | 'other'>(
    'ALL'
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePayment, setActivePayment] = useState<PaymentModalData | null>(null);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentApi.getStudentBillingSummary();
      setSummary(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat informasi billing');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBilling();
  }, [loadBilling]);

  const filteredTx = useMemo(() => {
    const list = summary?.transactions ?? [];
    if (statusFilter === 'ALL') return list;
    if (statusFilter === 'pending') return list.filter((t) => t.status === 'pending');
    if (statusFilter === 'settlement') return list.filter((t) => t.status === 'settlement');
    return list.filter((t) => t.status !== 'pending' && t.status !== 'settlement');
  }, [summary, statusFilter]);

  if (!user) return null;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div>
        <div className="font-mono text-[11px] font-bold uppercase text-[#DC171F]">
          REGISTRASI // INFO BILLING &amp; PEMBAYARAN
        </div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
          Info Billing &amp; Riwayat Pembayaran
        </h1>
        <p className="text-xs sm:text-sm text-zinc-600 mt-1">
          {user.primary_role === 'mahasiswa'
            ? 'Pantau tagihan SPP, bahan ajar, dan sertifikasi serta selesaikan pembayaran digital.'
            : 'Pantau tagihan pendaftaran, pelatihan, dan sertifikasi serta selesaikan pembayaran digital.'}
        </p>
      </div>

      {/* Identity Card */}
      <div className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <div className="font-mono text-[10px] uppercase text-zinc-500">
            {user.primary_role === 'mahasiswa' ? 'NIM' : 'Email Akun'}
          </div>
          <div className="font-mono font-bold text-[#18181B] mt-0.5">
            {user.primary_role === 'mahasiswa' ? (user.mahasiswaProfile?.nim ?? '-') : user.email}
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase text-zinc-500">
            {user.primary_role === 'mahasiswa' ? 'Nama Mahasiswa' : 'Nama Peserta'}
          </div>
          <div className="font-bold text-[#18181B] mt-0.5">{user.nama_lengkap}</div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase text-zinc-500">
            {user.primary_role === 'mahasiswa' ? 'Program Studi' : 'Instansi / Status'}
          </div>
          <div className="font-bold text-[#18181B] mt-0.5">
            {user.primary_role === 'mahasiswa'
              ? (user.mahasiswaProfile?.prodi?.namaProdi ?? '-')
              : (user.publicParticipantProfile?.instansi ?? 'Peserta Umum')}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* 2 Summary KPI Cards ala MyUT Info Tagihan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#18181B] text-white rounded-2xl p-5 space-y-1">
          <div className="font-mono text-[11px] uppercase text-zinc-400 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-amber-400" /> Tagihan Saat Ini
          </div>
          <div className="font-display font-extrabold text-3xl">
            Rp {(summary?.active_bill_total ?? 0).toLocaleString('id-ID')}
          </div>
          <p className="text-[11px] text-zinc-400">
            Total tagihan aktif yang perlu diselesaikan sebelum jatuh tempo.
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-1">
          <div className="font-mono text-[11px] uppercase text-zinc-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Total Tagihan Lunas
          </div>
          <div className="font-display font-extrabold text-3xl text-[#18181B]">
            Rp {(summary?.paid_bill_total ?? 0).toLocaleString('id-ID')}
          </div>
          <p className="text-[11px] text-zinc-500">
            Akumulasi seluruh tagihan yang telah terbayarkan.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'ALL', label: 'Semua Billing' },
              { key: 'pending', label: 'Menunggu Pembayaran' },
              { key: 'settlement', label: 'Sudah Terbayar' },
              { key: 'other', label: 'Batal / Kedaluwarsa' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded-full font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                statusFilter === tab.key
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nomor billing atau keterangan..."
            className="pl-8 pr-3 py-1.5 rounded-full bg-white border border-zinc-300 text-xs w-60"
          />
        </div>
      </div>

      {/* Billing History Table */}
      <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center font-mono text-xs text-zinc-500">
            Memuat riwayat billing...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#F7F5F0] font-mono uppercase text-[11px] text-zinc-600">
                <tr>
                  <th className="p-4">#</th>
                  <th className="p-4">Masa Registrasi</th>
                  <th className="p-4">Nomor Billing</th>
                  <th className="p-4">Jenis &amp; Keterangan</th>
                  <th className="p-4">Total Tagihan</th>
                  <th className="p-4">Status Bayar</th>
                  <th className="p-4">Tanggal Lunas</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filteredTx.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-zinc-500">
                      Tidak ada data billing pada kategori ini.
                    </td>
                  </tr>
                ) : (
                  filteredTx
                    .filter((tx) => {
                      const q = search.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        tx.orderId.toLowerCase().includes(q) ||
                        (tx.billingTitle ?? '').toLowerCase().includes(q) ||
                        formatTransactionItemType(tx.itemType).toLowerCase().includes(q)
                      );
                    })
                    .slice((page - 1) * pageSize, page * pageSize)
                    .map((tx, idx) => (
                    <tr key={tx.id}>
                      <td className="p-4 font-mono text-zinc-500">
                        {(page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="p-4 font-mono">
                        {tx.tahunAkademik
                          ? `${tx.tahunAkademik.kode} — ${tx.tahunAkademik.nama}`
                          : '-'}
                      </td>
                      <td className="p-4 font-mono font-bold">{tx.orderId}</td>
                      <td className="p-4">
                        <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                          {formatTransactionItemType(tx.itemType)}
                        </div>
                        <div className="font-medium text-[#18181B]">
                          {tx.billingTitle ?? tx.orderId}
                        </div>
                      </td>
                      <td className="p-4 font-mono font-bold">
                        Rp {Number(tx.amount).toLocaleString('id-ID')}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                            tx.status === 'settlement'
                              ? 'bg-emerald-100 text-emerald-800'
                              : tx.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {tx.status === 'settlement'
                            ? 'Sudah Terbayar'
                            : tx.status === 'pending'
                              ? 'Belum Terbayar'
                              : formatTransactionStatus(tx.status)}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-zinc-500">
                        {tx.paidAt ? new Date(tx.paidAt).toLocaleDateString('id-ID') : '-'}
                      </td>
                      <td className="p-4 text-right">
                        {tx.status === 'pending' ? (
                          <button
                            type="button"
                            onClick={() =>
                              setActivePayment({
                                transactionId: tx.id,
                                orderId: tx.orderId,
                                amount: Number(tx.amount),
                                itemName: tx.billingTitle ?? `${tx.itemType} — ${tx.orderId}`,
                              })
                            }
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#DC171F] text-white font-mono text-[10px] font-bold uppercase cursor-pointer hover:bg-red-700"
                          >
                            <CreditCard className="w-3 h-3" /> Bayar
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                            <Receipt className="w-3 h-3" /> Selesai
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 pb-4">
          <AdminPaginationBar
            page={page}
            pageSize={pageSize}
            totalItems={
              filteredTx.filter((tx) => {
                const q = search.trim().toLowerCase();
                if (!q) return true;
                return (
                  tx.orderId.toLowerCase().includes(q) ||
                  (tx.billingTitle ?? '').toLowerCase().includes(q) ||
                  formatTransactionItemType(tx.itemType).toLowerCase().includes(q)
                );
              }).length
            }
            onPageChange={setPage}
          />
        </div>
      </div>

      <PaymentModal
        payment={activePayment}
        onClose={() => setActivePayment(null)}
        onSettled={loadBilling}
      />
    </section>
  );
}
