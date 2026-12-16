import { RecordTrainingAttendanceSchema } from '@mystiepi/shared';
import { Calendar, CheckCircle2, MapPin } from 'lucide-react';
import { useState } from 'react';
import {
  lecturerApi,
  type AssessorSkemaItem,
  type SkemaEnrollmentItem,
} from '../../lib/lecturerApi';
import { validateWithSchema } from '../../lib/validation';

interface AssessorTrainingTabProps {
  skema: AssessorSkemaItem;
  enrollments: SkemaEnrollmentItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AssessorTrainingTab({
  skema,
  enrollments,
  onRefresh,
  onError,
  onNotice,
}: AssessorTrainingTabProps) {
  const [trainingNote, setTrainingNote] = useState<Record<string, string>>({});
  const [busyEnrollmentId, setBusyEnrollmentId] = useState<string | null>(null);

  const handleMarkAttendance = async (
    enrollmentId: string,
    status: 'attending' | 'completed' | 'failed'
  ) => {
    const parsed = validateWithSchema(RecordTrainingAttendanceSchema, {
      status,
      notes: trainingNote[enrollmentId] || undefined,
      issue_training_certificate: status === 'completed',
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    setBusyEnrollmentId(enrollmentId);
    try {
      await lecturerApi.recordTrainingAttendance(enrollmentId, parsed.data);
      onNotice(
        status === 'completed'
          ? 'Peserta ditandai lulus pelatihan & sertifikat pelatihan diterbitkan.'
          : `Status kehadiran diperbarui menjadi ${status}.`
      );
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mencatat kehadiran pelatihan');
    } finally {
      setBusyEnrollmentId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
            {skema.kodeSkema} • {skema.deliveryMode}
          </div>
          <div className="font-display font-bold text-sm">{skema.namaSkema}</div>
        </div>
        <div className="flex flex-wrap gap-3 font-mono text-[11px] text-zinc-600">
          {skema.lokasiOffline && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {skema.lokasiOffline}
            </span>
          )}
          {skema.jadwalMulai && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(skema.jadwalMulai).toLocaleString('id-ID')}
              {skema.jadwalSelesai
                ? ` – ${new Date(skema.jadwalSelesai).toLocaleString('id-ID')}`
                : ''}
            </span>
          )}
        </div>
      </div>

      {enrollments.length === 0 ? (
        <p className="text-sm text-zinc-500">Belum ada peserta terdaftar di pelatihan ini.</p>
      ) : (
        <div className="space-y-3">
          {enrollments.map((enr) => (
            <div
              key={enr.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
            >
              <div>
                <strong className="text-sm">{enr.user.namaLengkap}</strong> (
                {enr.user.mahasiswaProfile?.nim ?? enr.user.email})
                <div className="font-mono text-[11px] text-zinc-500 mt-1">
                  Status Daftar: {enr.status} • Kehadiran:{' '}
                  <strong className="uppercase text-[#DC171F]">
                    {enr.trainingAttendance?.status ?? 'BELUM DICATAT'}
                  </strong>
                </div>
                {enr.trainingAttendance?.notes && (
                  <div className="text-[11px] text-zinc-600 mt-0.5">
                    Catatan: {enr.trainingAttendance.notes}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Catatan instruktur..."
                  value={trainingNote[enr.id] ?? ''}
                  onChange={(e) => setTrainingNote((p) => ({ ...p, [enr.id]: e.target.value }))}
                  className="px-3 py-1.5 rounded-full bg-[#F7F5F0] border border-zinc-300"
                />
                <button
                  type="button"
                  disabled={busyEnrollmentId === enr.id}
                  onClick={() => void handleMarkAttendance(enr.id, 'attending')}
                  className="px-3.5 py-2 rounded-full bg-[#F7F5F0] font-mono font-bold uppercase hover:bg-zinc-200 cursor-pointer disabled:opacity-50"
                >
                  Hadir
                </button>
                <button
                  type="button"
                  disabled={busyEnrollmentId === enr.id}
                  onClick={() => void handleMarkAttendance(enr.id, 'failed')}
                  className="px-3.5 py-2 rounded-full bg-red-50 text-red-700 border border-red-200 font-mono font-bold uppercase hover:bg-red-100 cursor-pointer disabled:opacity-50"
                >
                  Tidak Hadir / Gagal
                </button>
                <button
                  type="button"
                  disabled={busyEnrollmentId === enr.id}
                  onClick={() => void handleMarkAttendance(enr.id, 'completed')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-emerald-700 text-white font-mono font-bold uppercase cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                  {busyEnrollmentId === enr.id ? 'Memproses...' : 'Lulus & Terbit Sertifikat'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
