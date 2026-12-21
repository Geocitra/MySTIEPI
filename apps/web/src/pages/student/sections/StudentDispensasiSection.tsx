import { CreateDispensasiSchema } from '@mystiepi/shared';
import { FileUp, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PortalModal } from '../../../components/ui/PortalModal';
import { PortalPaginationBar } from '../../../components/ui/PortalPaginationBar';
import { studentApi, type DispensationItem } from '../../../lib/studentApi';
import {
  formatDispensasiJenis,
  formatDispensasiStatus,
  formatDispensasiTarget,
} from '../../../lib/uiLabels';
import { validateWithSchema } from '../../../lib/validation';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentDispensasiSection() {
  const { kelasId, sesiList, tugasList, setError, setNotice } = useStudentClassContext();
  const [searchParams] = useSearchParams();

  const initialType = searchParams.get('targetType') === 'sesi' ? 'sesi' : 'tugas';
  const initialId = searchParams.get('targetId') ?? '';

  const [dispensations, setDispensations] = useState<DispensationItem[]>([]);
  const [modalOpen, setModalOpen] = useState(Boolean(initialId));
  const [dispTargetType, setDispTargetType] = useState<'tugas' | 'sesi'>(initialType);
  const [dispTargetId, setDispTargetId] = useState(initialId);
  const [dispJenis, setDispJenis] = useState<'izin' | 'sakit' | 'dinas_kerja'>('izin');
  const [dispAlasan, setDispAlasan] = useState('');
  const [dispFileUrl, setDispFileUrl] = useState('');
  const [uploadingDisp, setUploadingDisp] = useState(false);
  const [submittingDisp, setSubmittingDisp] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const loadDispensations = useCallback(async () => {
    try {
      const res = await studentApi.listMyDispensations();
      const sesiIds = new Set(sesiList.map((s) => s.id));
      const tugasIds = new Set(tugasList.map((t) => t.id));
      setDispensations(
        res.data.filter(
          (d) =>
            (d.targetType === 'sesi' && sesiIds.has(d.targetId)) ||
            (d.targetType === 'tugas' && tugasIds.has(d.targetId))
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat riwayat izin');
    }
  }, [sesiList, tugasList, setError]);

  useEffect(() => {
    void loadDispensations();
  }, [loadDispensations]);

  const handleUploadDispFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadingDisp(true);
    setError(null);
    try {
      const res = await studentApi.uploadDispensationFile(file);
      setDispFileUrl(res.data.file_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah bukti izin');
    } finally {
      setUploadingDisp(false);
    }
  };

  const handleSubmitDispensation = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateDispensasiSchema, {
      kelas_id: kelasId,
      target_type: dispTargetType,
      target_id: dispTargetId,
      jenis: dispJenis,
      alasan: dispAlasan,
      bukti_url: dispFileUrl,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    setSubmittingDisp(true);
    try {
      await studentApi.createDispensation(parsed.data);
      setNotice('Pengajuan izin & dispensasi berhasil dikirim ke Dosen.');
      setDispAlasan('');
      setDispFileUrl('');
      setModalOpen(false);
      await loadDispensations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pengajuan izin');
    } finally {
      setSubmittingDisp(false);
    }
  };

  const filteredDispensations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dispensations.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.alasan.toLowerCase().includes(q) ||
        formatDispensasiJenis(d.jenis).toLowerCase().includes(q)
      );
    });
  }, [dispensations, search, statusFilter]);

  const pagedDispensations = filteredDispensations.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-lg uppercase">
            Riwayat Pengajuan Izin &amp; Dispensasi ({filteredDispensations.length})
          </h2>
          <p className="text-xs text-zinc-500">
            Ajukan izin tidak hadir sesi atau perpanjangan tenggat tugas dengan bukti pendukung.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Ajukan Izin / Dispensasi
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari alasan atau jenis..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs w-52"
            />
          </div>
          <select
            aria-label="Filter status izin"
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

        {filteredDispensations.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada pengajuan izin atau dispensasi.</p>
        ) : (
          <div className="divide-y divide-zinc-200 border-y border-zinc-200">
            {pagedDispensations.map((d) => (
              <div key={d.id} className="py-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold uppercase text-[#DC171F]">
                    {formatDispensasiTarget(d.targetType)} • {formatDispensasiJenis(d.jenis)}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      d.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : d.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {formatDispensasiStatus(d.status)}
                  </span>
                </div>
                <p className="text-zinc-700">{d.alasan}</p>
                {d.status === 'approved' && d.extendedDeadlineAt && (
                  <div className="font-mono text-[11px] font-bold text-emerald-700">
                    Perpanjangan Tenggat: {new Date(d.extendedDeadlineAt).toLocaleString('id-ID')}
                  </div>
                )}
                {d.catatanReviewer && (
                  <div className="text-[11px] text-zinc-500">
                    Catatan Dosen: {d.catatanReviewer}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <PortalPaginationBar
          page={page}
          pageSize={pageSize}
          totalItems={filteredDispensations.length}
          onPageChange={setPage}
        />
      </div>

      <PortalModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Ajukan Izin / Dispensasi"
        subtitle="Permohonan Akademik"
      >
        <form onSubmit={handleSubmitDispensation} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={dispTargetType}
              onChange={(e) => {
                setDispTargetType(e.target.value as 'tugas' | 'sesi');
                setDispTargetId('');
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="tugas">Perpanjangan Tugas</option>
              <option value="sesi">Izin Tidak Hadir Sesi</option>
            </select>
            <select
              value={dispJenis}
              onChange={(e) => setDispJenis(e.target.value as 'izin' | 'sakit' | 'dinas_kerja')}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="izin">Izin</option>
              <option value="sakit">Sakit</option>
              <option value="dinas_kerja">Dinas Kerja</option>
            </select>
          </div>
          <select
            required
            value={dispTargetId}
            onChange={(e) => setDispTargetId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="">
              {dispTargetType === 'sesi' ? '-- Pilih Sesi Kuliah --' : '-- Pilih Tugas --'}
            </option>
            {dispTargetType === 'sesi'
              ? sesiList.map((s) => (
                  <option key={s.id} value={s.id}>
                    Pertemuan {s.pertemuanKe}: {s.judul}
                  </option>
                ))
              : tugasList.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.judul}
                  </option>
                ))}
          </select>
          <textarea
            required
            rows={3}
            value={dispAlasan}
            onChange={(e) => setDispAlasan(e.target.value)}
            placeholder="Jelaskan alasan izin/dispensasi (minimal 10 karakter)..."
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F7F5F0] border border-dashed border-zinc-400 cursor-pointer text-xs">
            <span className="truncate">
              {uploadingDisp ? 'Mengunggah...' : dispFileUrl || 'Unggah surat/bukti (PDF/JPG)'}
            </span>
            <FileUp className="w-4 h-4 shrink-0" />
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => void handleUploadDispFile(e.target.files?.[0])}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploadingDisp || submittingDisp}
              className="px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
            >
              {submittingDisp ? 'Mengirim...' : 'Kirim Pengajuan Izin'}
            </button>
          </div>
        </form>
      </PortalModal>
    </div>
  );
}
