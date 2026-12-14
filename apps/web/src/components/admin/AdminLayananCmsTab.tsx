import {
  RespondTicketSchema,
  ReviewDataChangeRequestSchema,
} from '@mystiepi/shared';
import { useState } from 'react';
import {
  adminApi,
  type AdminDataChangeItem,
  type AdminTicketItem,
} from '../../lib/adminApi';
import { downloadAuthenticatedFile } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';

export { AdminCmsTab } from './AdminCmsTab';

interface AdminLayananTabProps {
  tickets: AdminTicketItem[];
  dataChanges: AdminDataChangeItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminLayananTab({
  tickets,
  dataChanges,
  onRefresh,
  onError,
  onNotice,
}: AdminLayananTabProps) {
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});
  const [ticketStatus, setTicketStatus] = useState<Record<string, 'in_review' | 'responded' | 'closed'>>({});
  const [dcNote, setDcNote] = useState<Record<string, string>>({});

  const handleRespondTicket = async (id: string) => {
    const parsed = validateWithSchema(RespondTicketSchema, {
      status: ticketStatus[id] ?? 'responded',
      ...(ticketReply[id]?.trim() ? { response_text: ticketReply[id].trim() } : {}),
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.respondTicket(id, parsed.data);
      onNotice('Status & balasan tiket PPID diperbarui.');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membalas tiket');
    }
  };

  const handleReviewDataChange = async (id: string, status: 'approved' | 'rejected') => {
    const parsed = validateWithSchema(ReviewDataChangeRequestSchema, {
      status,
      ...(dcNote[id]?.trim() ? { catatan_reviewer: dcNote[id].trim() } : {}),
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.reviewStudentRequest(id, parsed.data);
      onNotice(`Pengajuan perubahan data berhasil di-${status}.`);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memproses perubahan data');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="space-y-3">
        <h2 className="font-display font-bold text-lg uppercase">Tiket PPID &amp; Helpdesk</h2>
        {tickets.map((t) => (
          <div
            key={t.id}
            className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-2 text-xs"
          >
            <div className="flex flex-wrap justify-between gap-2 font-mono font-bold">
              <span>{t.ticketNumber} • {t.kategori}</span>
              <span className="uppercase">{t.status}</span>
            </div>
            <div className="text-[11px] text-zinc-500">
              Pemohon: {t.isAnonymous ? 'Anonim' : `${t.pemohonNama ?? '-'} (${t.pemohonEmail ?? '-'})`}
            </div>
            <div className="font-bold">{t.subjek}</div>
            <p className="text-zinc-600">{t.deskripsi}</p>
            {t.lampiranUrl && (
              <button
                type="button"
                onClick={() =>
                  void downloadAuthenticatedFile(t.lampiranUrl!, `${t.ticketNumber}-lampiran`)
                }
                className="font-mono text-[11px] font-bold text-[#DC171F] hover:underline cursor-pointer"
              >
                Unduh Lampiran Tiket
              </button>
            )}
            <div className="flex flex-wrap gap-2">
              <select
                aria-label={`Status tiket ${t.ticketNumber}`}
                value={ticketStatus[t.id] ?? (t.status === 'in_review' || t.status === 'closed' ? t.status : 'responded')}
                onChange={(e) =>
                  setTicketStatus((p) => ({
                    ...p,
                    [t.id]: e.target.value as 'in_review' | 'responded' | 'closed',
                  }))
                }
                className="px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300 font-mono text-[11px]"
              >
                <option value="in_review">in_review</option>
                <option value="responded">responded</option>
                <option value="closed">closed</option>
              </select>
              <input
                type="text"
                placeholder="Tulis balasan resmi..."
                value={ticketReply[t.id] ?? t.responseText ?? ''}
                onChange={(e) => setTicketReply((p) => ({ ...p, [t.id]: e.target.value }))}
                className="flex-1 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
              />
              <button
                type="button"
                onClick={() => void handleRespondTicket(t.id)}
                className="px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="font-display font-bold text-lg uppercase">
          Review Ubah Data Mahasiswa
        </h2>
        {dataChanges.map((dc) => (
          <div
            key={dc.id}
            className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-2 text-xs"
          >
            <div className="flex justify-between font-mono font-bold">
              <span>{dc.mahasiswa?.nim ?? '-'}</span>
              <span className="uppercase">{dc.status}</span>
            </div>
            <div className="rounded-lg bg-[#F7F5F0] p-2.5 space-y-1">
              {Object.entries(dc.fieldChangesJson ?? {}).map(([field, val]) => (
                <div key={field} className="flex justify-between gap-2 text-[11px]">
                  <span className="font-mono text-zinc-500">{field}</span>
                  <span className="font-semibold text-[#18181B]">{String(val)}</span>
                </div>
              ))}
            </div>
            <p className="text-zinc-600">{dc.reason}</p>
            {dc.status === 'pending' && (
              <input
                type="text"
                placeholder="Catatan reviewer (opsional / wajib saat tolak)..."
                value={dcNote[dc.id] ?? ''}
                onChange={(e) => setDcNote((p) => ({ ...p, [dc.id]: e.target.value }))}
                className="w-full px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void downloadAuthenticatedFile(dc.buktiUrl, 'bukti-ubah-data')}
                className="font-mono font-bold text-[#DC171F] hover:underline cursor-pointer"
              >
                Unduh Bukti
              </button>
              {dc.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleReviewDataChange(dc.id, 'approved')}
                    className="px-3 py-1.5 rounded-full bg-emerald-700 text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    Setujui
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewDataChange(dc.id, 'rejected')}
                    className="px-3 py-1.5 rounded-full bg-red-600 text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    Tolak
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
