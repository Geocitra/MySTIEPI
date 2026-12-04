import { CheckCircle2, CreditCard, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { portalUserApi } from '../../lib/api';

export interface PaymentModalData {
  transactionId: string;
  orderId: string;
  itemName: string;
  amount: string | number;
  redirectUrl?: string | null;
  sandboxEnabled?: boolean;
}

interface PaymentModalProps {
  payment: PaymentModalData | null;
  onClose: () => void;
  onSettled: () => Promise<void> | void;
}

export function PaymentModal({ payment, onClose, onSettled }: PaymentModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!payment) return null;

  const canSandbox = payment.sandboxEnabled ?? import.meta.env.DEV;

  const handleSandboxPay = async () => {
    setBusy(true);
    setError(null);
    try {
      await portalUserApi.sandboxSettleTransaction(payment.transactionId);
      setSuccessMsg('Pembayaran berhasil dikonfirmasi lunas. Akses program telah diaktifkan.');
      await onSettled();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses simulasi pembayaran');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-zinc-200 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                Tagihan Pembayaran
              </span>
              <h3 className="font-display font-extrabold text-base text-[#18181B]">
                {payment.itemName}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-500 cursor-pointer"
            aria-label="Tutup modal pembayaran"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-[#F7F5F0] space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Order ID</span>
            <span className="font-mono font-bold text-[#18181B]">{payment.orderId}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Total Tagihan</span>
            <span className="font-display font-extrabold text-base text-[#18181B]">
              Rp {Number(payment.amount).toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {successMsg ? (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Selesai
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {payment.redirectUrl && (
              <a
                href={payment.redirectUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase hover:bg-blue-700"
              >
                <span>Bayar via Midtrans Snap</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <div className="p-3 rounded-xl border border-zinc-200 text-[11px] text-zinc-600 space-y-1">
              <div className="font-mono font-bold text-[#18181B] uppercase">
                Metode Pembayaran / Konfirmasi
              </div>
              <p>
                {payment.redirectUrl
                  ? 'Setelah membayar di Midtrans Snap, status program otomatis aktif dalam beberapa detik.'
                  : 'Transfer sesuai nominal di atas atau konfirmasi melalui Admin Academy / Loket Kampus dengan menyertakan Order ID.'}
              </p>
            </div>

            {canSandbox && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSandboxPay()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-emerald-700 text-white font-mono text-xs font-bold uppercase hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{busy ? 'Memproses...' : 'Simulasi Bayar Lunas (Sandbox Dev)'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
