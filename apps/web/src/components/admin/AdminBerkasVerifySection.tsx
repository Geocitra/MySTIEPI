import {
  MAHASISWA_DOC_STATUSES,
  ReviewMahasiswaDocumentSchema,
  type MahasiswaDocStatus,
} from '@mystiepi/shared';
import { CheckCircle2, ExternalLink, FileCheck2, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { adminApi, type AdminMahasiswaDocumentItem } from '../../lib/adminApi';
import { downloadAuthenticatedFile } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import { AdminPaginationBar } from './AdminPaginationBar';

interface AdminBerkasVerifySectionProps {
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminBerkasVerifySection({
  onError,
  onNotice,
}: AdminBerkasVerifySectionProps) {
  const [docStatusFilter, setDocStatusFilter] = useState<MahasiswaDocStatus | ''>('');
  const [docs, setDocs] = useState<AdminMahasiswaDocumentItem[]>([]);
  const [docNotes, setDocNotes] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [loadingDocs, setLoadingDocs] = useState(true);

  const loadDocs = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const res = await adminApi.listMahasiswaDocuments(
        docStatusFilter === '' ? undefined : docStatusFilter
      );
      setDocs(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat berkas mahasiswa');
    } finally {
      setLoadingDocs(false);
    }
  }, [docStatusFilter, onError]);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  const handleReviewDoc = async (docId: string, status: 'verified' | 'revision_needed') => {
    const parsed = validateWithSchema(ReviewMahasiswaDocumentSchema, {
      status,
      ...(docNotes[docId]?.trim() ? { catatan: docNotes[docId].trim() } : {}),
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.reviewMahasiswaDocument(docId, parsed.data);
      onNotice(
        status === 'verified'
          ? 'Berkas mahasiswa berhasil diverifikasi.'
          : 'Permintaan revisi berkas mahasiswa berhasil dikirim.'
      );
      await loadDocs();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memproses verifikasi berkas');
    }
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-[#DC171F]" />
          <h2 className="font-display font-bold text-base uppercase">
            Antrean Verifikasi Berkas Mahasiswa ({docs.length})
          </h2>
        </div>
        <select
          value={docStatusFilter}
          onChange={(e) => {
            setDocStatusFilter(e.target.value as MahasiswaDocStatus | '');
            setPage(1);
          }}
          aria-label="Filter status berkas mahasiswa"
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 font-medium"
        >
          <option value="">Semua Status</option>
          {MAHASISWA_DOC_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {loadingDocs ? (
        <p className="font-mono text-zinc-500 py-6 text-center">Memuat daftar berkas mahasiswa...</p>
      ) : docs.length === 0 ? (
        <p className="text-zinc-500 py-6 text-center">
          Belum ada berkas mahasiswa untuk filter ini.
        </p>
      ) : (
        <div className="space-y-3">
          {docs.slice((page - 1) * 10, page * 10).map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-xl bg-[#F7F5F0] border border-zinc-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#DC171F]">
                    {doc.mahasiswa.nim} — {doc.mahasiswa.user.namaLengkap}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-zinc-300">
                    {doc.jenisDokumen}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      doc.status === 'verified'
                        ? 'bg-emerald-100 text-emerald-800'
                        : doc.status === 'revision_needed'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void downloadAuthenticatedFile(
                      doc.fileUrl,
                      `${doc.mahasiswa.nim}-${doc.jenisDokumen}.pdf`
                    )
                  }
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#18181B] hover:text-[#DC171F] cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" /> Unduh / Periksa Berkas
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Catatan revisi (wajib jika ditolak)..."
                  value={docNotes[doc.id] ?? doc.catatan ?? ''}
                  onChange={(e) => setDocNotes((p) => ({ ...p, [doc.id]: e.target.value }))}
                  className="px-3 py-1.5 rounded-xl bg-white border border-zinc-300 w-56"
                />
                <button
                  type="button"
                  onClick={() => void handleReviewDoc(doc.id, 'verified')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                </button>
                <button
                  type="button"
                  onClick={() => void handleReviewDoc(doc.id, 'revision_needed')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Minta Revisi
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <AdminPaginationBar
        page={page}
        pageSize={10}
        totalItems={docs.length}
        onPageChange={setPage}
      />
    </div>
  );
}
