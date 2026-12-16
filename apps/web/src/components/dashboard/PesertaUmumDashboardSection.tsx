import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { PaymentModalData } from '../billing/PaymentModal';
import {
  portalUserApi,
  publicApi,
  type MyPmbApplicationItem,
  type MyTicketItem,
  type MyTransactionItem,
} from '../../lib/api';
import { formatPmbStatus } from '../../lib/uiLabels';
import type { MyCertificateItem } from '../../lib/studentApi';

interface PesertaUmumDashboardSectionProps {
  myPmbApps: MyPmbApplicationItem[];
  pmbNotice: string | null;
  myTickets: MyTicketItem[];
  myTransactions: MyTransactionItem[];
  myCertificates: MyCertificateItem[];
  onSetPmbNotice: (msg: string | null) => void;
  onSetMyPmbApps: (apps: MyPmbApplicationItem[]) => void;
  onOpenPayment: (payment: PaymentModalData) => void;
}

export function PesertaUmumDashboardSection({
  myPmbApps,
  pmbNotice,
  myTickets,
  myTransactions,
  myCertificates,
  onSetPmbNotice,
  onSetMyPmbApps,
  onOpenPayment,
}: PesertaUmumDashboardSectionProps) {
  const [revisingId, setRevisingId] = useState<string | null>(null);
  const [checkoutBusyId, setCheckoutBusyId] = useState<string | null>(null);
  const [pmbError, setPmbError] = useState<string | null>(null);
  const [revDocs, setRevDocs] = useState<{
    ktp_url?: string;
    ijazah_url?: string;
    pas_foto_url?: string;
    transkrip_rpl_url?: string;
  }>({});
  const [revUploading, setRevUploading] = useState(false);

  const handleUploadRevisionFile = async (
    field: 'ktp_url' | 'ijazah_url' | 'pas_foto_url' | 'transkrip_rpl_url',
    file: File | undefined
  ) => {
    if (!file) return;
    setRevUploading(true);
    try {
      const uploaded = await publicApi.uploadPmbDocument(file);
      setRevDocs((prev) => ({ ...prev, [field]: uploaded.data.file_url }));
    } catch (err) {
      onSetPmbNotice(err instanceof Error ? err.message : 'Gagal mengunggah berkas revisi');
    } finally {
      setRevUploading(false);
    }
  };

  const handleSubmitRevision = async (applicantId: string) => {
    if (Object.keys(revDocs).length === 0) {
      onSetPmbNotice('Pilih minimal 1 berkas revisi untuk diunggah ulang.');
      return;
    }
    setRevUploading(true);
    try {
      await portalUserApi.updatePmbDocuments(applicantId, revDocs);
      const refreshed = await portalUserApi.listMyPmb();
      onSetMyPmbApps(refreshed.data);
      setRevisingId(null);
      setRevDocs({});
      onSetPmbNotice('Berkas revisi berhasil dikirim dan menunggu verifikasi ulang.');
    } catch (err) {
      onSetPmbNotice(err instanceof Error ? err.message : 'Gagal mengirim revisi berkas');
    } finally {
      setRevUploading(false);
    }
  };
  return (
    <div className="space-y-4">
      {myPmbApps.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="font-mono text-xs font-bold uppercase text-zinc-500">
              Status Pendaftaran PMB Saya ({myPmbApps.length})
            </div>
            <Link
              to="/pmb"
              className="font-mono text-[11px] font-bold uppercase text-[#DC171F] hover:underline"
            >
              Portal PMB →
            </Link>
          </div>
          {pmbNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
              {pmbNotice}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {myPmbApps.map((pmb) => (
              <div key={pmb.id} className="p-3 rounded-xl bg-[#F7F5F0] text-xs space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                  <span>{pmb.noPendaftaran}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-zinc-300 uppercase">
                    {formatPmbStatus(pmb.status)}
                  </span>
                </div>
                <div className="font-bold text-[#18181B]">
                  {pmb.prodiPilihan1.jenjang} {pmb.prodiPilihan1.namaProdi}
                </div>
                <div className="text-zinc-500">
                  {pmb.period.namaGelombang}
                  {pmb.cbtScore !== null && pmb.cbtScore !== undefined
                    ? ` • Skor CBT: ${pmb.cbtScore}`
                    : ''}
                </div>
                {pmb.catatanSeleksi && (
                  <div className="text-[11px] text-zinc-700">Catatan: {pmb.catatanSeleksi}</div>
                )}
                {pmb.period.requiresCbt &&
                  ['verified', 'selection_test'].includes(pmb.status) &&
                  pmb.period.exams &&
                  pmb.period.exams.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      {pmb.period.exams.map((ex) => {
                        const nowMs = Date.now();
                        const startMs = new Date(ex.windowStart).getTime();
                        const endMs = new Date(ex.windowEnd).getTime();
                        const isOpen = nowMs >= startMs && nowMs <= endMs;
                        const isUpcoming = nowMs < startMs;
                        return (
                          <div
                            key={ex.id}
                            className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-white border border-zinc-200"
                          >
                            <div className="text-[11px]">
                              <div className="font-bold text-[#18181B]">{ex.judul}</div>
                              <div className="font-mono text-[10px] text-zinc-500">
                                {ex.durasiMenit} menit • Tutup{' '}
                                {new Date(ex.windowEnd).toLocaleString('id-ID')}
                              </div>
                            </div>
                            {isOpen ? (
                              <Link
                                to={`/ujian/${ex.id}`}
                                className="px-3 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase hover:bg-[#DC171F] transition-colors"
                              >
                                Mulai Tes Seleksi CBT
                              </Link>
                            ) : isUpcoming ? (
                              <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold">
                                Dibuka {new Date(ex.windowStart).toLocaleString('id-ID')}
                              </span>
                            ) : (
                              <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-zinc-200 text-zinc-600">
                                Jendela Berakhir
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                {pmb.status === 'revision_needed' && (
                  <div className="pt-2 space-y-2 border-t border-zinc-200">
                    <button
                      type="button"
                      onClick={() => {
                        setRevisingId(revisingId === pmb.id ? null : pmb.id);
                        setRevDocs({});
                      }}
                      className="px-3 py-1.5 rounded-full bg-amber-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Unggah Ulang Berkas Revisi
                    </button>
                    {revisingId === pmb.id && (
                      <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-2 text-[11px]">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <label className="block">
                            <span className="font-mono text-[10px] uppercase text-zinc-600">KTP</span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(e) =>
                                void handleUploadRevisionFile('ktp_url', e.target.files?.[0])
                              }
                              className="block w-full text-[10px] mt-0.5"
                            />
                          </label>
                          <label className="block">
                            <span className="font-mono text-[10px] uppercase text-zinc-600">Ijazah / SKL</span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(e) =>
                                void handleUploadRevisionFile('ijazah_url', e.target.files?.[0])
                              }
                              className="block w-full text-[10px] mt-0.5"
                            />
                          </label>
                          <label className="block">
                            <span className="font-mono text-[10px] uppercase text-zinc-600">Pas Foto</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png"
                              onChange={(e) =>
                                void handleUploadRevisionFile('pas_foto_url', e.target.files?.[0])
                              }
                              className="block w-full text-[10px] mt-0.5"
                            />
                          </label>
                          <label className="block">
                            <span className="font-mono text-[10px] uppercase text-zinc-600">Transkrip RPL</span>
                            <input
                              type="file"
                              accept=".pdf"
                              onChange={(e) =>
                                void handleUploadRevisionFile('transkrip_rpl_url', e.target.files?.[0])
                              }
                              className="block w-full text-[10px] mt-0.5"
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          disabled={revUploading}
                          onClick={() => void handleSubmitRevision(pmb.id)}
                          className="px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                        >
                          {revUploading ? 'Mengunggah...' : 'Kirim Berkas Revisi'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {pmb.status === 'passed' && (
                  <div className="mt-1 space-y-1.5">
                    <p className="text-[11px] text-zinc-600">
                      Selamat, Anda dinyatakan <strong>LULUS</strong>. Selesaikan daftar ulang untuk mengonversi akun menjadi <strong>Mahasiswa Aktif</strong> dan memperoleh NIM resmi.
                    </p>
                    {pmbError && (
                      <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700">
                        {pmbError}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={checkoutBusyId === pmb.id}
                      onClick={() => {
                        setPmbError(null);
                        setCheckoutBusyId(pmb.id);
                        void portalUserApi
                          .checkoutPmbReRegistration(pmb.id)
                          .then((res) => {
                            if (res.data.transaction) {
                              const tx = res.data.transaction;
                              onOpenPayment({
                                transactionId: tx.id,
                                orderId: tx.orderId,
                                itemName: `Daftar Ulang PMB - ${pmb.period.namaGelombang}`,
                                amount: tx.amount,
                                redirectUrl: tx.midtransPayloadJson?.redirect_url ?? null,
                                sandboxEnabled: true,
                              });
                              onSetPmbNotice(
                                `Tagihan daftar ulang dibuat: ${tx.orderId} (Rp ${Number(tx.amount).toLocaleString('id-ID')})`
                              );
                            } else {
                              onSetPmbNotice('Daftar ulang selesai. Silakan muat ulang portal untuk masuk sebagai Mahasiswa.');
                            }
                            return portalUserApi.listMyPmb();
                          })
                          .then((r) => onSetMyPmbApps(r.data))
                          .catch((err) => {
                            setPmbError(
                              err instanceof Error
                                ? err.message
                                : 'Gagal memproses checkout daftar ulang PMB'
                            );
                          })
                          .finally(() => setCheckoutBusyId(null));
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#DC171F] text-white font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50"
                    >
                      {checkoutBusyId === pmb.id
                        ? 'Memproses...'
                        : Number(pmb.period.biayaDaftarUlang ?? 0) > 0
                          ? `Bayar Daftar Ulang (Rp ${Number(pmb.period.biayaDaftarUlang).toLocaleString('id-ID')})`
                          : 'Konfirmasi Daftar Ulang (Gratis)'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="font-mono text-xs font-bold uppercase text-zinc-500">
              Tiket PPID Saya ({myTickets.length})
            </div>
            <Link
              to="/ppid"
              className="font-mono text-[10px] font-bold uppercase text-[#DC171F] hover:underline"
            >
              Buat Tiket →
            </Link>
          </div>
          {myTickets.length === 0 ? (
            <p className="text-xs text-zinc-500">Belum ada tiket layanan PPID.</p>
          ) : (
            <div className="space-y-1.5">
              {myTickets.slice(0, 3).map((t) => (
                <div key={t.id} className="p-2.5 rounded-xl bg-[#F7F5F0] text-xs">
                  <div className="font-mono text-[10px] font-bold text-[#DC171F]">
                    {t.ticketNumber} • {t.status.toUpperCase()}
                  </div>
                  <div className="font-medium truncate">{t.subjek}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
          <div className="font-mono text-xs font-bold uppercase text-zinc-500">
            Riwayat Transaksi ({myTransactions.length})
          </div>
          {myTransactions.length === 0 ? (
            <p className="text-xs text-zinc-500">Belum ada riwayat transaksi pembayaran.</p>
          ) : (
            <div className="space-y-1.5">
              {myTransactions.slice(0, 5).map((tx) => (
                <div
                  key={tx.id}
                  className="p-2.5 rounded-xl bg-[#F7F5F0] text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-mono text-[10px] font-bold">
                      {tx.orderId} • {tx.status.toUpperCase()}
                    </div>
                    <div className="text-zinc-600">
                      Rp {Number(tx.amount).toLocaleString('id-ID')}
                    </div>
                  </div>
                  {tx.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPayment({
                          transactionId: tx.id,
                          orderId: tx.orderId,
                          itemName: `Tagihan ${tx.itemType}`,
                          amount: tx.amount,
                          redirectUrl: tx.midtransPayloadJson?.redirect_url,
                        })
                      }
                      className="px-3 py-1 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0"
                    >
                      Bayar
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
          <div className="font-mono text-xs font-bold uppercase text-zinc-500">
            Sertifikat Saya ({myCertificates.length})
          </div>
          {myCertificates.length === 0 ? (
            <p className="text-xs text-zinc-500">Belum ada sertifikat diterbitkan.</p>
          ) : (
            <div className="space-y-1.5">
              {myCertificates.slice(0, 3).map((c) => (
                <Link
                  key={c.id}
                  to={`/verify/${c.verificationToken}`}
                  className="block p-2.5 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 text-xs"
                >
                  <div className="font-mono text-[10px] font-bold text-emerald-700">
                    {c.nomorSertifikat}
                  </div>
                  <div className="font-medium truncate">{c.skema.namaSkema}</div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
