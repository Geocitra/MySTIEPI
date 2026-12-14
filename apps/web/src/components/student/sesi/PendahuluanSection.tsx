import { BookOpen, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import type { SesiKuliahItem } from '../../../lib/studentApi';

interface PendahuluanSectionProps {
  sesi: SesiKuliahItem;
  accessedSet: Set<string>;
  acceptingTataTertib: boolean;
  onAcceptTataTertib: () => Promise<void>;
  onOpenMaterial: (bahanId: string, fileUrl: string, judul: string) => Promise<void>;
}

export function PendahuluanSection({
  sesi,
  accessedSet,
  acceptingTataTertib,
  onAcceptTataTertib,
  onOpenMaterial,
}: PendahuluanSectionProps) {
  const accepted = Boolean(sesi.student_progress?.tata_tertib_accepted);
  const acceptedAt = sesi.student_progress?.tata_tertib_accepted_at;

  return (
    <div className="space-y-4">
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
          accepted ? 'bg-emerald-50/70 border-emerald-200' : 'bg-amber-50 border-amber-300'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-[#18181B]">
            <ShieldCheck
              className={`w-4 h-4 ${accepted ? 'text-emerald-700' : 'text-amber-700'}`}
            />
            Tata Tertib &amp; Etika Akademik Tutorial Online (Tuton)
          </div>
          {accepted ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase">
              <CheckCircle2 className="w-3.5 h-3.5" /> Disetujui
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full bg-amber-200 text-amber-900 font-mono text-[10px] font-bold uppercase">
              Wajib Sebelum Sesi 1–8
            </span>
          )}
        </div>

        <ul className="text-xs text-zinc-700 space-y-1 list-disc pl-5">
          <li>Mengisi kehadiran pada setiap sesi (Sesi 1–8) sebelum mengunduh materi inisiasi atau mengirim tanggapan forum.</li>
          <li>Menjunjung tinggi integritas akademik &amp; bebas plagiarisme pada Forum Diskusi (Sesi 1, 2, 4, 6, 8) dan Tugas Tutorial (Sesi 3, 5, 7).</li>
          <li>Nilai Tuton (20% Kehadiran + 30% Diskusi + 50% Tugas) berkontribusi ke nilai akhir apabila capaian UAS memenuhi ambang batas minimal.</li>
        </ul>

        {accepted ? (
          <p className="text-[11px] font-mono text-emerald-800">
            Disetujui pada{' '}
            {acceptedAt ? new Date(acceptedAt).toLocaleString('id-ID') : 'sesi sebelumnya'}. Seluruh
            sesi perkuliahan siap diikuti.
          </p>
        ) : (
          <button
            type="button"
            disabled={acceptingTataTertib}
            onClick={() => void onAcceptTataTertib()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {acceptingTataTertib ? 'Menyimpan...' : 'Saya Setuju Tata Tertib Tuton'}
          </button>
        )}
      </div>

      {/* Dokumen RAT / Orientasi Sesi 0 */}
      <div className="p-3.5 rounded-xl bg-[#F7F5F0] space-y-2 text-xs">
        <div className="font-mono text-[10px] font-bold uppercase text-zinc-500 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[#DC171F]" />
          Rancangan Aktivitas Tutorial (RAT) &amp; Orientasi ({sesi.bahanAjars?.length ?? 0})
        </div>
        {!sesi.bahanAjars || sesi.bahanAjars.length === 0 ? (
          <p className="text-zinc-500 text-[11px]">Belum ada lampiran RAT atau bahan pengantar.</p>
        ) : (
          <div className="space-y-1.5">
            {sesi.bahanAjars.map((b) => {
              const isRead = accessedSet.has(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => void onOpenMaterial(b.id, b.fileUrl, b.judul)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-zinc-200 hover:border-[#DC171F] text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium truncate">
                    <FileText className="w-3.5 h-3.5 text-[#DC171F] shrink-0" />
                    <span className="truncate">{b.judul}</span>
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold uppercase shrink-0 ${
                      isRead ? 'text-emerald-700' : 'text-zinc-500'
                    }`}
                  >
                    {isRead ? 'Sudah Dibaca ✓' : 'Buka'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
