import { CreateDispensasiSchema } from '@mystiepi/shared';
import { FileUp } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { studentApi, type DispensationItem } from '../../../lib/studentApi';
import { validateWithSchema } from '../../../lib/validation';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentDispensasiSection() {
  const { kelasId, sesiList, tugasList, setError, setNotice } = useStudentClassContext();
  const [searchParams] = useSearchParams();

  const initialType = searchParams.get('targetType') === 'sesi' ? 'sesi' : 'tugas';
  const initialId = searchParams.get('targetId') ?? '';

  const [dispensations, setDispensations] = useState<DispensationItem[]>([]);
  const [dispTargetType, setDispTargetType] = useState<'tugas' | 'sesi'>(initialType);
  const [dispTargetId, setDispTargetId] = useState(initialId);
  const [dispJenis, setDispJenis] = useState<'izin' | 'sakit' | 'dinas_kerja'>('izin');
  const [dispAlasan, setDispAlasan] = useState('');
  const [dispFileUrl, setDispFileUrl] = useState('');
  const [uploadingDisp, setUploadingDisp] = useState(false);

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
    try {
      await studentApi.createDispensation(parsed.data);
      setNotice('Pengajuan izin & dispensasi berhasil dikirim ke Dosen.');
      setDispAlasan('');
      setDispFileUrl('');
      await loadDispensations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pengajuan izin');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmitDispensation}
        className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <h2 className="font-display font-extrabold text-lg uppercase">
          Ajukan Izin / Dispensasi
        </h2>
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
        <button
          type="submit"
          disabled={uploadingDisp}
          className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
        >
          Kirim Pengajuan Izin
        </button>
      </form>

      <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <h2 className="font-display font-extrabold text-lg uppercase">
          Riwayat Pengajuan Saya ({dispensations.length})
        </h2>
        {dispensations.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada pengajuan izin atau dispensasi.</p>
        ) : (
          <div className="divide-y divide-zinc-200 border-y border-zinc-200">
            {dispensations.map((d) => (
              <div key={d.id} className="py-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold uppercase text-[#DC171F]">
                    {d.targetType} • {d.jenis}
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
                    {d.status}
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
      </div>
    </div>
  );
}
