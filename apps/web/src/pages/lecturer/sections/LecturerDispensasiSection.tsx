import { CheckCircle2, Search, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ReviewDispensasiSchema } from '@mystiepi/shared';
import { PortalPaginationBar } from '../../../components/ui/PortalPaginationBar';
import { downloadAuthenticatedFile } from '../../../lib/api';
import { lecturerApi, type ClassDispensationItem } from '../../../lib/lecturerApi';
import { validateWithSchema } from '../../../lib/validation';
import { formatDispensasiStatus } from '../../../lib/uiLabels';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerDispensasiSection() {
  const { kelasId, setError, setNotice } = useLecturerClassContext();
  const [dispensations, setDispensations] = useState<ClassDispensationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [extendedDeadlineByDisp, setExtendedDeadlineByDisp] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const loadDispensations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await lecturerApi.listDispensationsByKelas(kelasId);
      setDispensations(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar permohonan izin');
    } finally {
      setLoading(false);
    }
  }, [kelasId, setError]);

  useEffect(() => {
    void loadDispensations();
  }, [loadDispensations]);

  const handleReviewDispensation = async (
    disp: ClassDispensationItem,
    status: 'approved' | 'rejected'
  ) => {
    const rawDeadline = extendedDeadlineByDisp[disp.id]?.trim();
    const parsed = validateWithSchema(ReviewDispensasiSchema, {
      status,
      target_type: disp.targetType,
      ...(status === 'approved' && disp.targetType === 'tugas' && rawDeadline
        ? { extended_deadline_at: new Date(rawDeadline) }
        : {}),
      ...(status === 'rejected' ? { catatan_reviewer: 'Ditolak oleh dosen pengampu' } : {}),
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    setBusyId(disp.id);
    try {
      await lecturerApi.reviewDispensation(disp.id, parsed.data);
      setNotice(
        status === 'approved'
          ? 'Permohonan izin mahasiswa disetujui.'
          : 'Permohonan izin mahasiswa ditolak.'
      );
      await loadDispensations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses permohonan izin');
    } finally {
      setBusyId(null);
    }
  };

  const filteredDispensations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dispensations.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (!q) return true;
      const nama = d.mahasiswa?.user.namaLengkap?.toLowerCase() ?? '';
      const nim = d.mahasiswa?.nim?.toLowerCase() ?? '';
      return nama.includes(q) || nim.includes(q) || d.alasan.toLowerCase().includes(q);
    });
  }, [dispensations, search, statusFilter]);
  const pagedDispensations = filteredDispensations.slice((page - 1) * pageSize, page * pageSize);

  if (loading) {
    return <p className="text-xs font-mono text-zinc-500">Memuat permohonan izin...</p>;
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
        <div className="font-display font-extrabold text-sm uppercase">
          Daftar Pengajuan Izin &amp; Dispensasi ({filteredDispensations.length})
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari mahasiswa / alasan..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs w-48"
            />
          </div>
          <select
            aria-label="Filter status dispensasi"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'pending' | 'approved' | 'rejected');
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="all">Semua Status</option>
            <option value="pending">Menunggu Keputusan</option>
            <option value="approved">Disetujui</option>
            <option value="rejected">Ditolak</option>
          </select>
        </div>
      </div>

      {filteredDispensations.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Tidak ada permohonan izin atau dispensasi mahasiswa yang cocok.
        </p>
      ) : (
        <>
          {pagedDispensations.map((d) => (
          <div
            key={d.id}
            className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
          >
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2 font-bold">
                <span>
                  {d.mahasiswa?.user.namaLengkap ?? 'Mahasiswa'} ({d.mahasiswa?.nim ?? '-'})
                </span>
                <span className="font-mono uppercase text-[#DC171F]">{d.jenis}</span>
                <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                  {d.targetType}
                </span>
              </div>
              {d.target_judul && (
                <div className="font-mono text-[11px] text-zinc-700">
                  Target: <strong>{d.target_judul}</strong>
                  {d.target_deadline_at && (
                    <span className="text-zinc-500">
                      {' '}
                      • Tenggat awal: {new Date(d.target_deadline_at).toLocaleString('id-ID')}
                    </span>
                  )}
                </div>
              )}
              <p className="text-zinc-600">{d.alasan}</p>
              {d.status === 'approved' && d.extendedDeadlineAt && (
                <div className="font-mono text-[11px] font-bold text-emerald-700">
                  Perpanjangan Tenggat: {new Date(d.extendedDeadlineAt).toLocaleString('id-ID')}
                </div>
              )}
              <button
                type="button"
                onClick={() => void downloadAuthenticatedFile(d.buktiUrl, 'bukti-dispensasi')}
                className="font-mono font-bold text-[#DC171F] hover:underline cursor-pointer"
              >
                Lihat Bukti Pendukung
              </button>
            </div>

            {d.status === 'pending' ? (
              <div className="flex flex-col sm:items-end gap-2 shrink-0">
                {d.targetType === 'tugas' && (
                  <label className="flex flex-col gap-1 text-[11px] font-mono text-zinc-600">
                    <span>Perpanjangan Tenggat (Wajib untuk Dispensasi Tugas)</span>
                    <input
                      type="datetime-local"
                      value={extendedDeadlineByDisp[d.id] ?? ''}
                      onChange={(e) =>
                        setExtendedDeadlineByDisp((prev) => ({
                          ...prev,
                          [d.id]: e.target.value,
                        }))
                      }
                      aria-label={`Perpanjangan tenggat ${d.target_judul ?? 'tugas'}`}
                      className="px-2.5 py-1.5 rounded-xl border border-zinc-300 bg-[#F7F5F0] text-[#18181B]"
                    />
                  </label>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === d.id}
                    onClick={() => void handleReviewDispensation(d, 'approved')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-emerald-700 text-white font-mono font-bold uppercase cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> {busyId === d.id ? '...' : 'Setujui'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === d.id}
                    onClick={() => void handleReviewDispensation(d, 'rejected')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-red-600 text-white font-mono font-bold uppercase cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> {busyId === d.id ? '...' : 'Tolak'}
                  </button>
                </div>
              </div>
            ) : (
              <span className="font-mono font-bold uppercase">{formatDispensasiStatus(d.status)}</span>
            )}
          </div>
        ))}
          <PortalPaginationBar
            page={page}
            pageSize={pageSize}
            totalItems={filteredDispensations.length}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
