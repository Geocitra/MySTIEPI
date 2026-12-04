import { CreateDataChangeRequestSchema } from '@mystiepi/shared';
import { CheckCircle2, Clock, FileUp, Send, X, XCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  studentRequestsApi,
  type DataChangeRequestItem,
  type StudentProfileDetailDto,
} from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';

interface DataChangeRequestModalProps {
  open: boolean;
  onClose: () => void;
  detail: StudentProfileDetailDto;
  requests: DataChangeRequestItem[];
  onSubmitted: () => Promise<void>;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Menunggu Review', cls: 'bg-amber-100 text-amber-800' },
  approved: { label: 'Disetujui', cls: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'Ditolak', cls: 'bg-red-100 text-red-800' },
};

export function DataChangeRequestModal({
  open,
  onClose,
  detail,
  requests,
  onSubmitted,
}: DataChangeRequestModalProps) {
  const [namaLengkap, setNamaLengkap] = useState('');
  const [noHp, setNoHp] = useState('');
  const [nik, setNik] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [namaIbu, setNamaIbu] = useState('');
  const [nomorIjazah, setNomorIjazah] = useState('');
  const [reason, setReason] = useState('');
  const [buktiUrl, setBuktiUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!open) return null;

  const handleUploadBukti = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await studentRequestsApi.uploadEvidence(file);
      setBuktiUrl(res.data.file_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah bukti dokumen');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const fieldChanges: Record<string, string> = {};
    if (namaLengkap.trim()) fieldChanges.nama_lengkap = namaLengkap.trim();
    if (noHp.trim()) fieldChanges.no_hp = noHp.trim();
    if (nik.trim()) fieldChanges.nik = nik.trim();
    if (tempatLahir.trim()) fieldChanges.tempat_lahir = tempatLahir.trim();
    if (tanggalLahir.trim()) fieldChanges.tanggal_lahir = tanggalLahir.trim();
    if (namaIbu.trim()) fieldChanges.nama_ibu = namaIbu.trim();
    if (nomorIjazah.trim()) fieldChanges.nomor_ijazah = nomorIjazah.trim();

    const parsed = validateWithSchema(CreateDataChangeRequestSchema, {
      field_changes: fieldChanges,
      reason,
      bukti_url: buktiUrl,
    });
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }

    setSubmitting(true);
    try {
      await studentRequestsApi.create(parsed.data);
      setSuccess('Pengajuan perubahan data berhasil dikirim ke Admin Akademik.');
      setNamaLengkap('');
      setNoHp('');
      setNik('');
      setTempatLahir('');
      setTanggalLahir('');
      setNamaIbu('');
      setNomorIjazah('');
      setReason('');
      setBuktiUrl('');
      await onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pengajuan');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h3 className="font-display font-extrabold text-base text-[#18181B]">
              Pengajuan Perubahan Data Vital (Verifikasi Admin Akademik)
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Isi hanya field yang ingin diperbaiki beserta dokumen pendukung (KTP/KK/Ijazah).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-[#18181B] hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Nama Lengkap Baru (Saat ini: {detail.user.namaLengkap})
                </label>
                <input
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  placeholder="Kosongkan jika tidak diubah"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  NIK Baru (Saat ini: {detail.biodata?.nik ?? '-'})
                </label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="16 digit NIK"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Tempat Lahir Baru (Saat ini: {detail.biodata?.tempatLahir ?? '-'})
                </label>
                <input
                  type="text"
                  value={tempatLahir}
                  onChange={(e) => setTempatLahir(e.target.value)}
                  placeholder="Contoh: PADANG"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Tanggal Lahir Baru
                </label>
                <input
                  type="date"
                  value={tanggalLahir}
                  onChange={(e) => setTanggalLahir(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Nama Ibu Kandung Baru (Saat ini: {detail.biodata?.namaIbu ?? '-'})
                </label>
                <input
                  type="text"
                  value={namaIbu}
                  onChange={(e) => setNamaIbu(e.target.value)}
                  placeholder="Kosongkan jika tidak diubah"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  No. Handphone Utama (Saat ini: {detail.user.noHp ?? '-'})
                </label>
                <input
                  type="text"
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Nomor Ijazah Pendidikan Terakhir (Saat ini: {detail.biodata?.nomorIjazah ?? '-'})
                </label>
                <input
                  type="text"
                  value={nomorIjazah}
                  onChange={(e) => setNomorIjazah(e.target.value)}
                  placeholder="Kosongkan jika tidak diubah"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                Alasan Pengajuan *
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Jelaskan alasan perbaikan data (misal: penyesuaian sesuai ijazah dan KTP terbaru)..."
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold cursor-pointer">
                <FileUp className="w-4 h-4 text-[#1D4ED8]" />
                {uploading ? 'Mengunggah...' : buktiUrl ? 'Bukti Terunggah ✓' : 'Unggah Dokumen Bukti *'}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => handleUploadBukti(e.target.files?.[0])}
                />
              </label>

              <button
                type="submit"
                disabled={submitting || uploading}
                className="inline-flex items-center gap-2 rounded-full bg-[#18181B] hover:bg-[#1D4ED8] text-white px-5 py-2 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
              </button>
            </div>
          </form>

          {requests.length > 0 && (
            <div className="pt-4 border-t border-zinc-200 space-y-2.5">
              <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Riwayat Pengajuan Perubahan Data
              </h4>
              <div className="space-y-2">
                {requests.map((r) => {
                  const badge = STATUS_BADGE[r.status] ?? STATUS_BADGE.pending;
                  return (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl border border-zinc-200 bg-zinc-50/70 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${badge.cls}`}
                          >
                            {r.status === 'approved' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : r.status === 'rejected' ? (
                              <XCircle className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {badge.label}
                          </span>
                          <span className="font-mono text-[10px] text-zinc-400">
                            {new Date(r.createdAt).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                        <p className="text-xs text-[#18181B] font-medium">{r.reason}</p>
                        {r.catatanReviewer && (
                          <p className="text-[11px] text-zinc-500">Catatan: {r.catatanReviewer}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
