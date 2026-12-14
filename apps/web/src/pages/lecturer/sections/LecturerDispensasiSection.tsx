import { CheckCircle2, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ReviewDispensasiSchema } from '@mystiepi/shared';
import { downloadAuthenticatedFile } from '../../../lib/api';
import { lecturerApi, type ClassDispensationItem } from '../../../lib/lecturerApi';
import { validateWithSchema } from '../../../lib/validation';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerDispensasiSection() {
  const { kelasId, setError, setNotice } = useLecturerClassContext();
  const [dispensations, setDispensations] = useState<ClassDispensationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [extendedDeadlineByDisp, setExtendedDeadlineByDisp] = useState<Record<string, string>>({});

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
    }
  };

  if (loading) {
    return <p className="text-xs font-mono text-zinc-500">Memuat permohonan izin...</p>;
  }

  return (
    <div className="space-y-3">
      {dispensations.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Belum ada permohonan izin atau dispensasi mahasiswa di kelas ini.
        </p>
      ) : (
        dispensations.map((d) => (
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
                    onClick={() => void handleReviewDispensation(d, 'approved')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-emerald-700 text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewDispensation(d, 'rejected')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-red-600 text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Tolak
                  </button>
                </div>
              </div>
            ) : (
              <span className="font-mono font-bold uppercase">{d.status}</span>
            )}
          </div>
        ))
      )}
    </div>
  );
}
