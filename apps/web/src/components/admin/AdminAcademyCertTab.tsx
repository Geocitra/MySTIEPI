import { RevokeCertificateSchema } from '@mystiepi/shared';
import { Ban, ExternalLink, Search, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  adminApi,
  type AdminCertificateItem,
  type AdminSkemaItem,
} from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminAcademyCertTabProps {
  skemas: AdminSkemaItem[];
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminAcademyCertTab({ skemas, onError, onNotice }: AdminAcademyCertTabProps) {
  const [certs, setCerts] = useState<AdminCertificateItem[]>([]);
  const [skemaFilter, setSkemaFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  const loadCertificates = useCallback(async () => {
    try {
      const res = await adminApi.listManageCertificates({
        ...(skemaFilter ? { skema_id: skemaFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setCerts(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar sertifikat');
    }
  }, [skemaFilter, statusFilter, search, onError]);

  useEffect(() => {
    void loadCertificates();
  }, [loadCertificates]);

  const handleRevokeSubmit = async (e: FormEvent, certId: string) => {
    e.preventDefault();
    const parsed = validateWithSchema(RevokeCertificateSchema, { reason: revokeReason });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await adminApi.revokeCertificate(certId, parsed.data);
      onNotice('Sertifikat berhasil dicabut (revoked).');
      setRevokingId(null);
      setRevokeReason('');
      await loadCertificates();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mencabut sertifikat');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div className="md:col-span-2 relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor sertifikat, nama, email, atau NIM..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
        </div>
        <select
          value={skemaFilter}
          onChange={(e) => setSkemaFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        >
          <option value="">Semua Skema</option>
          {skemas.map((s) => (
            <option key={s.id} value={s.id}>
              {s.kodeSkema} — {s.namaSkema}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        >
          <option value="">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="revoked">Dicabut (Revoked)</option>
        </select>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
          <h2 className="font-display font-bold text-base uppercase">
            Daftar Sertifikat Terbit ({certs.length})
          </h2>
        </div>

        {certs.length === 0 ? (
          <p className="text-zinc-500">Tidak ada sertifikat yang sesuai filter.</p>
        ) : (
          <div className="space-y-2.5">
            {certs.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl bg-[#F7F5F0] border border-zinc-200 space-y-2"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs text-[#18181B]">
                        {c.nomorSertifikat}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                          c.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {c.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px]">
                        {c.certificateType}
                      </span>
                    </div>
                    <div className="text-zinc-800 font-semibold">
                      {c.user.namaLengkap}{' '}
                      <span className="font-mono text-[10px] text-zinc-500">
                        ({c.user.mahasiswaProfile?.nim ?? c.user.email})
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-zinc-500">
                      {c.skema.kodeSkema} — {c.skema.namaSkema} • Terbit:{' '}
                      {new Date(c.issuedAt).toLocaleDateString('id-ID')}
                    </div>
                    {c.status === 'revoked' && c.revokeReason && (
                      <div className="text-[11px] text-red-700 font-medium">
                        Alasan dicabut: {c.revokeReason}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`/verify/${c.verificationToken}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase text-zinc-700 hover:border-[#18181B]"
                    >
                      <ExternalLink className="w-3 h-3" /> Verifikasi
                    </a>
                    {c.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRevokingId(revokingId === c.id ? null : c.id);
                          setRevokeReason('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        <Ban className="w-3 h-3" /> Cabut
                      </button>
                    )}
                  </div>
                </div>

                {revokingId === c.id && (
                  <form
                    onSubmit={(e) => void handleRevokeSubmit(e, c.id)}
                    className="pt-2 border-t border-zinc-200 flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      required
                      minLength={5}
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      placeholder="Masukkan alasan pencabutan sertifikat (min. 5 karakter)..."
                      className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-zinc-300 text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-full bg-red-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Konfirmasi Cabut
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
