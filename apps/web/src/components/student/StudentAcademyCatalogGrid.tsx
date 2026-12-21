import { Calendar, CheckCircle2, Clock, Lock, MapPin } from 'lucide-react';
import type { SkemaSertifikasiItem } from '../../lib/api';
import type { MyEnrollmentItem } from '../../lib/studentApi';
import { formatDeliveryMode, formatTargetAudience } from '../../lib/uiLabels';

interface StudentAcademyCatalogGridProps {
  skemas: SkemaSertifikasiItem[];
  enrollments: MyEnrollmentItem[];
  skemaNameMap: Map<string, string>;
  activeSkemaIdSet: Set<string | null>;
  nowMs: number;
  busySkemaId: string | null;
  isMahasiswa: boolean;
  onResumePayment: (enrollment: MyEnrollmentItem, namaSkema: string) => void;
  onEnrollOrCheckout: (skema: SkemaSertifikasiItem) => void;
}

export function StudentAcademyCatalogGrid({
  skemas,
  enrollments,
  skemaNameMap,
  activeSkemaIdSet,
  nowMs,
  busySkemaId,
  isMahasiswa,
  onResumePayment,
  onEnrollOrCheckout,
}: StudentAcademyCatalogGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {skemas.map((s) => {
        const prereqName = s.prerequisiteSkemaId
          ? skemaNameMap.get(s.prerequisiteSkemaId)
          : null;
        const prereqMissing =
          Boolean(s.prerequisiteSkemaId) && !activeSkemaIdSet.has(s.prerequisiteSkemaId!);
        const existingEnrollment = enrollments.find((e) => e.skemaId === s.id);
        const isClosed = Boolean(s.jadwalSelesai && new Date(s.jadwalSelesai).getTime() < nowMs);

        return (
          <div
            key={s.id}
            className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#F7F5F0]">
                  {s.kodeSkema}
                </span>
                <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-red-50 text-[#DC171F]">
                  {formatDeliveryMode(s.deliveryMode)}
                </span>
                <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                  {formatTargetAudience(s.targetAudience)}
                </span>
                {isClosed && (
                  <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-700">
                    DITUTUP
                  </span>
                )}
                {existingEnrollment && (
                  <span
                    className={`font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                      existingEnrollment.status === 'active'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {existingEnrollment.status === 'active' ? 'TERDAFTAR' : 'MENUNGGU BAYAR'}
                  </span>
                )}
              </div>

              <h3 className="font-display font-bold text-base text-[#18181B]">{s.namaSkema}</h3>
              {s.deskripsi && <p className="text-xs text-zinc-600 line-clamp-3">{s.deskripsi}</p>}

              <div className="space-y-1 text-[11px] text-zinc-600">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span>
                    Durasi {s.durasiMenit} menit • Passing Grade {s.passingGrade}%
                  </span>
                </div>
                {(s.jadwalMulai || s.jadwalSelesai) && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#DC171F] shrink-0" />
                    <span>
                      {s.jadwalMulai
                        ? new Date(s.jadwalMulai).toLocaleDateString('id-ID')
                        : 'Fleksibel'}{' '}
                      –{' '}
                      {s.jadwalSelesai
                        ? new Date(s.jadwalSelesai).toLocaleDateString('id-ID')
                        : 'Terbuka'}
                    </span>
                  </div>
                )}
                {s.lokasiOffline && (
                  <div className="flex items-center gap-1.5 text-zinc-700">
                    <MapPin className="w-3.5 h-3.5 text-[#DC171F] shrink-0" />
                    <span>{s.lokasiOffline}</span>
                  </div>
                )}
              </div>

              {s.prerequisiteSkemaId && (
                <div
                  className={`p-2.5 rounded-xl text-[11px] flex items-start gap-2 ${
                    prereqMissing
                      ? 'bg-amber-50 border border-amber-200 text-amber-800'
                      : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  }`}
                >
                  {prereqMissing ? (
                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  )}
                  <span>
                    Prasyarat: <strong>{prereqName ?? 'Pelatihan Terkait'}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
              <div className="font-mono text-xs font-bold">
                {Number(s.biaya) > 0 ? `Rp ${Number(s.biaya).toLocaleString('id-ID')}` : 'GRATIS'}
              </div>
              {existingEnrollment?.status === 'pending_payment' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (existingEnrollment.transaction) {
                      onResumePayment(existingEnrollment, s.namaSkema);
                    } else {
                      onEnrollOrCheckout(s);
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-amber-600 text-white font-mono text-xs font-bold uppercase hover:bg-amber-700 cursor-pointer"
                >
                  Lanjutkan Bayar
                </button>
              ) : (
                <button
                  type="button"
                  disabled={
                    busySkemaId === s.id ||
                    Boolean(existingEnrollment) ||
                    isClosed ||
                    (!isMahasiswa && s.targetAudience === 'MAHASISWA_ONLY')
                  }
                  onClick={() => onEnrollOrCheckout(s)}
                  className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                >
                  {existingEnrollment
                    ? 'Sudah Terdaftar'
                    : isClosed
                      ? 'Sudah Ditutup'
                      : !isMahasiswa && s.targetAudience === 'MAHASISWA_ONLY'
                        ? 'Khusus Mahasiswa'
                        : busySkemaId === s.id
                          ? 'Proses...'
                          : Number(s.biaya) > 0
                            ? 'Daftar & Bayar'
                            : 'Daftar Program'}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
