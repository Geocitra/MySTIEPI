import { ReviewPraAsesmenSchema } from '@mystiepi/shared';
import { ExternalLink, FileCheck2 } from 'lucide-react';
import { useState } from 'react';
import { lecturerApi, type SkemaEnrollmentItem } from '../../lib/lecturerApi';
import { validateWithSchema } from '../../lib/validation';

interface AssessorPraAsesmenPanelProps {
  enrollments: SkemaEnrollmentItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AssessorPraAsesmenPanel({
  enrollments,
  onRefresh,
  onError,
  onNotice,
}: AssessorPraAsesmenPanelProps) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyEnrollmentId, setBusyEnrollmentId] = useState<string | null>(null);

  const submittedOrReviewed = enrollments.filter(
    (e) => e.praAsesmenStatus && e.praAsesmenStatus !== 'NOT_SUBMITTED'
  );

  const handleReview = async (enrollmentId: string, status: 'APPROVED' | 'REVISION_NEEDED') => {
    const note =
      notes[enrollmentId]?.trim() ||
      (status === 'APPROVED'
        ? 'Berkas APL-01/APL-02 lengkap dan layak uji kompetensi.'
        : 'Mohon lengkapi bukti portofolio APL-02.');
    const parsed = validateWithSchema(ReviewPraAsesmenSchema, { status, note });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    setBusyEnrollmentId(enrollmentId);
    try {
      await lecturerApi.reviewPraAsesmen(enrollmentId, parsed.data);
      onNotice(`Pra-asesmen diperbarui menjadi ${status}.`);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memverifikasi pra-asesmen');
    } finally {
      setBusyEnrollmentId(null);
    }
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
      <div className="flex items-center gap-2">
        <FileCheck2 className="w-4 h-4 text-[#DC171F]" />
        <h2 className="font-display font-bold text-base uppercase">
          Verifikasi Pra-Asesmen APL-01 / APL-02 ({submittedOrReviewed.length})
        </h2>
      </div>

      {submittedOrReviewed.length === 0 ? (
        <p className="text-zinc-500">
          Belum ada asesi yang mengunggah berkas portofolio &amp; asesmen mandiri pada skema ini.
        </p>
      ) : (
        <div className="space-y-3">
          {submittedOrReviewed.map((enr) => (
            <div
              key={enr.id}
              className="p-4 rounded-xl bg-[#F7F5F0] border border-zinc-200 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong>{enr.user.namaLengkap}</strong>{' '}
                  <span className="font-mono text-[10px] text-zinc-500">
                    ({enr.user.mahasiswaProfile?.nim ?? enr.user.email})
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase">
                  {enr.praAsesmenStatus}
                </span>
              </div>

              {enr.selfAssessmentNotes && (
                <p className="text-zinc-700 bg-white rounded-lg p-2.5 border border-zinc-200">
                  {enr.selfAssessmentNotes}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {enr.portfolioUrl && (
                  <a
                    href={enr.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase text-[#DC171F]"
                  >
                    <ExternalLink className="w-3 h-3" /> Buka Portofolio
                  </a>
                )}
                <input
                  type="text"
                  placeholder="Catatan verifikasi asesor..."
                  value={notes[enr.id] ?? enr.praAsesmenNote ?? ''}
                  onChange={(e) => setNotes((p) => ({ ...p, [enr.id]: e.target.value }))}
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-full bg-white border border-zinc-300"
                />
                <button
                  type="button"
                  disabled={busyEnrollmentId === enr.id}
                  onClick={() => void handleReview(enr.id, 'APPROVED')}
                  className="px-3 py-1.5 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50"
                >
                  {busyEnrollmentId === enr.id ? 'Menyimpan...' : 'Layak Uji (Approve)'}
                </button>
                <button
                  type="button"
                  disabled={busyEnrollmentId === enr.id}
                  onClick={() => void handleReview(enr.id, 'REVISION_NEEDED')}
                  className="px-3 py-1.5 rounded-full bg-amber-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50"
                >
                  Minta Revisi
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
