import { CreateInstrukturAsesorSchema } from '@mystiepi/shared';
import { Banknote, CheckCircle2, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminApi, type AdminBillingTransactionItem } from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminAcademyBillingTabProps {
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
  onAssessorCreated?: () => void;
}

export function AdminAcademyBillingTab({
  onError,
  onNotice,
  onAssessorCreated,
}: AdminAcademyBillingTabProps) {
  const [transactions, setTransactions] = useState<AdminBillingTransactionItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');

  // Create Instruktur / Asesor state
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [noHp, setNoHp] = useState('');

  const loadTransactions = useCallback(async () => {
    try {
      const res = await adminApi.listAdminTransactions(statusFilter || undefined);
      setTransactions(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat transaksi academy');
    }
  }, [statusFilter, onError]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const handlePayCommission = async (txId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.markCommissionPaid(txId);
      onNotice('Komisi Growth Partner berhasil ditandai sudah dibayar (PAID).');
      await loadTransactions();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mencairkan komisi');
    }
  };

  const handleConfirmTransaction = async (txId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.confirmTransactionManual(txId);
      onNotice('Pembayaran transaksi dikonfirmasi lunas (SETTLEMENT) dan akses peserta diaktifkan.');
      await loadTransactions();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengonfirmasi pembayaran');
    }
  };

  const handleCreateAssessor = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateInstrukturAsesorSchema, {
      nama_lengkap: nama,
      email,
      password,
      ...(noHp.trim() ? { no_hp: noHp.trim() } : {}),
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await adminApi.createInstrukturAsesor(parsed.data);
      onNotice('Akun Instruktur / Asesor LSP berhasil dibuat.');
      setNama('');
      setEmail('');
      setPassword('');
      setNoHp('');
      onAssessorCreated?.();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat akun instruktur/asesor');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Banknote className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-base uppercase">
              Transaksi Academy &amp; Komisi Growth Partner ({transactions.length})
            </h2>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          >
            <option value="">Semua Status</option>
            <option value="settlement">Settlement</option>
            <option value="pending">Pending</option>
            <option value="expire">Expire</option>
            <option value="refund">Refund</option>
          </select>
        </div>

        {transactions.length === 0 ? (
          <p className="text-zinc-500">Belum ada transaksi pelatihan atau sertifikasi.</p>
        ) : (
          <div className="space-y-2.5">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="p-3.5 rounded-xl bg-[#F7F5F0] border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-xs">{tx.orderId}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                        tx.status === 'settlement'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {tx.status}
                    </span>
                  </div>
                  <div className="text-zinc-800 font-semibold">
                    {tx.user?.namaLengkap ?? 'Peserta'} — Rp{' '}
                    {Number(tx.amount).toLocaleString('id-ID')}
                  </div>
                  {tx.growthPartnerUser && (
                    <div className="font-mono text-[10px] text-zinc-600">
                      Referral: {tx.growthPartnerUser.namaLengkap} • Komisi: Rp{' '}
                      {Number(tx.commissionAmount).toLocaleString('id-ID')} ({tx.commissionStatus})
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {tx.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => void handleConfirmTransaction(tx.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#DC171F] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Konfirmasi Lunas
                    </button>
                  )}
                  {tx.commissionStatus === 'ELIGIBLE' && (
                    <button
                      type="button"
                      onClick={() => void handlePayCommission(tx.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Cairkan Komisi
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleCreateAssessor}
        className="lg:col-span-4 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#DC171F]" />
          <h2 className="font-display font-bold text-base uppercase">
            Buat Akun Instruktur / Asesor
          </h2>
        </div>
        <input
          type="text"
          required
          placeholder="Nama Lengkap"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
        <input
          type="email"
          required
          placeholder="Email Instruktur/Asesor"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
        <input
          type="password"
          required
          minLength={8}
          placeholder="Password awal (min. 8 karakter)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
        <input
          type="text"
          placeholder="No. HP (opsional)"
          value={noHp}
          onChange={(e) => setNoHp(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
        <button
          type="submit"
          className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
        >
          Simpan Akun Asesor
        </button>
      </form>
    </div>
  );
}
