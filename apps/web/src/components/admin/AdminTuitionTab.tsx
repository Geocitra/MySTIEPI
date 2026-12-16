import { CreateTuitionBillSchema } from '@mystiepi/shared';
import { CheckCircle2, Plus } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  adminApi,
  type AdminTuitionTransactionItem,
  type AdminUserItem,
  type TahunAkademikItem,
} from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import { AdminModal } from './AdminModal';
import { AdminPaginationBar } from './AdminPaginationBar';

interface AdminTuitionTabProps {
  tahuns: TahunAkademikItem[];
  prodis: ProdiItem[];
  users: AdminUserItem[];
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

const formatRupiah = (amount: string | number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

export function AdminTuitionTab({
  tahuns,
  prodis,
  users,
  onError,
  onNotice,
}: AdminTuitionTabProps) {
  const [bills, setBills] = useState<AdminTuitionTransactionItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [tahunAkademikId, setTahunAkademikId] = useState('');
  const [billingTitle, setBillingTitle] = useState('SPP Semester Aktif');
  const [amount, setAmount] = useState<number>(2500000);
  const [dueDate, setDueDate] = useState('');
  const [prodiId, setProdiId] = useState('');
  const [angkatan, setAngkatan] = useState('');
  const [userId, setUserId] = useState('');

  const mahasiswaUsers = users.filter((u) => u.primaryRole === 'mahasiswa' && u.isActive);

  useEffect(() => {
    if (!tahunAkademikId && tahuns.length > 0) {
      const active = tahuns.find((t) => t.isActive) ?? tahuns[0];
      if (active) setTahunAkademikId(active.id);
    }
  }, [tahuns, tahunAkademikId]);

  const loadBills = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listAdminTuition(statusFilter || undefined);
      setBills(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar tagihan SPP');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, onError]);

  useEffect(() => {
    void loadBills();
  }, [loadBills]);

  const handleGenerateTuition = async (e: FormEvent) => {
    e.preventDefault();
    const rawPayload = {
      tahun_akademik_id: tahunAkademikId,
      billing_title: billingTitle,
      amount,
      due_date: dueDate,
      ...(userId ? { user_id: userId } : {}),
      ...(prodiId ? { prodi_id: prodiId } : {}),
      ...(angkatan.trim() ? { angkatan: Number(angkatan) } : {}),
    };
    const parsed = validateWithSchema(CreateTuitionBillSchema, rawPayload);
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }

    onError(null);
    onNotice(null);
    setSubmitting(true);
    try {
      const res = await adminApi.createTuitionBills({
        tahun_akademik_id: parsed.data.tahun_akademik_id,
        billing_title: parsed.data.billing_title,
        amount: parsed.data.amount,
        due_date: dueDate,
        ...(parsed.data.user_id ? { user_id: parsed.data.user_id } : {}),
        ...(parsed.data.prodi_id ? { prodi_id: parsed.data.prodi_id } : {}),
        ...(parsed.data.angkatan !== undefined ? { angkatan: parsed.data.angkatan } : {}),
      });
      onNotice(
        `Tagihan SPP berhasil diproses: ${res.data.created_count} tagihan baru dibuat, ${res.data.skipped_count} dilewati (sudah ada).`
      );
      setCreateOpen(false);
      await loadBills();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menerbitkan tagihan SPP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmManual = async (txId: string, orderId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.confirmTransactionManual(txId);
      onNotice(`Pembayaran tagihan SPP ${orderId} berhasil dikonfirmasi lunas.`);
      setCreateOpen(false);
      await loadBills();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengonfirmasi pembayaran SPP');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter status tagihan SPP"
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-mono"
          >
            <option value="">Semua Status</option>
            <option value="pending">Pending</option>
            <option value="settlement">Lunas (Settlement)</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Terbitkan Tagihan SPP
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4 text-xs">
        <h3 className="font-display font-bold text-base uppercase">
          Daftar Tagihan SPP Mahasiswa ({bills.length})
        </h3>

        {loading ? (
          <p className="text-zinc-500 font-mono py-4">Memuat tagihan SPP...</p>
        ) : bills.length === 0 ? (
          <p className="text-zinc-500 py-4">Belum ada tagihan SPP yang diterbitkan.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[10px] uppercase text-zinc-500">
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">Mahasiswa</th>
                  <th className="py-2 pr-3">Judul / Masa</th>
                  <th className="py-2 pr-3">Nominal</th>
                  <th className="py-2 pr-3">Jatuh Tempo</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {bills.slice((page - 1) * 10, page * 10).map((bill) => {
                  const isOverdue =
                    bill.status === 'pending' &&
                    bill.dueDate &&
                    new Date(bill.dueDate).getTime() < Date.now();
                  return (
                    <tr key={bill.id}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#18181B]">
                        {bill.orderId}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold">{bill.user?.namaLengkap ?? '-'}</div>
                        <div className="font-mono text-[10px] text-zinc-500">
                          NIM {bill.user?.mahasiswaProfile?.nim ?? '-'}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div>{bill.billingTitle ?? 'SPP Semester'}</div>
                        <div className="font-mono text-[10px] text-zinc-500">
                          {bill.tahunAkademik?.nama ?? '-'}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-bold">
                        {formatRupiah(bill.amount)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px]">
                        {bill.dueDate ? (
                          <span className={isOverdue ? 'text-red-700 font-bold' : 'text-zinc-600'}>
                            {new Date(bill.dueDate).toLocaleDateString('id-ID')}
                            {isOverdue ? ' (Lewat)' : ''}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            bill.status === 'settlement'
                              ? 'bg-emerald-100 text-emerald-800'
                              : isOverdue
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {bill.status}
                        </span>
                      </td>
                      <td className="py-2.5">
                        {bill.status === 'pending' ? (
                          <button
                            type="button"
                            onClick={() => void handleConfirmManual(bill.id, bill.orderId)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase hover:bg-emerald-800 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Konfirmasi Lunas
                          </button>
                        ) : (
                          <span className="font-mono text-[10px] text-zinc-400">Terverifikasi</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <AdminPaginationBar
          page={page}
          pageSize={10}
          totalItems={bills.length}
          onPageChange={setPage}
        />
      </div>

      <AdminModal
        open={createOpen}
        title="Terbitkan Tagihan SPP / UKT"
        subtitle="3. Keuangan & Kontrol"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleGenerateTuition} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Tahun Akademik</span>
              <select
                required
                value={tahunAkademikId}
                onChange={(e) => setTahunAkademikId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="">-- Pilih Tahun Akademik --</option>
                {tahuns.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.kode} — {t.nama}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Judul Tagihan</span>
              <input
                type="text"
                required
                value={billingTitle}
                onChange={(e) => setBillingTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Nominal (IDR)</span>
              <input
                type="number"
                required
                min={1000}
                step={1000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Jatuh Tempo</span>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">
                Filter Prodi (Opsional)
              </span>
              <select
                value={prodiId}
                onChange={(e) => setProdiId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="">Semua Prodi</option>
                {prodis.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.kodeProdi} — {p.namaProdi}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">
                Angkatan (Opsional)
              </span>
              <input
                type="number"
                min={2000}
                max={2100}
                placeholder="Cth. 2026"
                value={angkatan}
                onChange={(e) => setAngkatan(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
          </div>
          <label className="block space-y-1 text-[11px]">
            <span className="font-mono font-bold uppercase text-zinc-500">
              Mahasiswa Spesifik (Opsional)
            </span>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="">Semua Mahasiswa Aktif</option>
              {mahasiswaUsers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.mahasiswaProfile?.nim ?? '-'} — {m.namaLengkap}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Memproses...' : 'Terbitkan Tagihan SPP'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
