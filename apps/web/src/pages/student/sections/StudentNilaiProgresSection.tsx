import { Award, BookOpen, CheckCircle2, ClipboardCheck, MessageSquare, TrendingUp } from 'lucide-react';
import { InfoTooltip } from '../../../components/ui/InfoTooltip';
import { useEffect, useState } from 'react';
import { studentApi, type StudentClassGradingSummary } from '../../../lib/studentApi';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentNilaiProgresSection() {
  const { kelasId, setError } = useStudentClassContext();
  const [summary, setSummary] = useState<StudentClassGradingSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    studentApi
      .getClassGradingSummary(kelasId)
      .then((res) => {
        if (active) setSummary(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat progres & nilai kelas');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kelasId, setError]);

  if (loading) {
    return (
      <div className="p-8 text-center font-mono text-xs text-zinc-500">
        Memuat rekap progres &amp; nilai berjalan...
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 text-xs text-zinc-500">
        Data nilai &amp; progres belum tersedia untuk kelas ini.
      </div>
    );
  }

  const isFinal = Boolean(summary.nilai_akhir?.is_finalized);
  const isUtTuton = summary.grading_mode === 'UT_TUTON';

  return (
    <div className="space-y-5">
      {isUtTuton && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-900">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase">
              <span>Skema Nilai UT Tuton (20% Kehadiran + 30% Diskusi + 50% Tugas)</span>
              <InfoTooltip
                title="Kontribusi Nilai Tuton"
                description="Nilai Tuton otomatis dihitung ke nilai akhir jika nilai UAS mencapai batas minimal. Jika UAS di bawah batas minimal, bobot Tuton tidak dihitung."
              />
            </div>
            <p className="mt-0.5 text-blue-800">
              Nilai Tuton ({summary.skor_tuton ?? 0}) berkontribusi{' '}
              <strong>{summary.effective_tuton_weight ?? 0}%</strong> ke Nilai Akhir apabila nilai
              UAS ≥ {summary.min_uas_for_tuton ?? 30}.
            </p>
          </div>
          <span
            className={`font-mono text-[10px] font-bold uppercase px-3 py-1 rounded-full ${
              summary.uas_threshold_met
                ? 'bg-emerald-700 text-white'
                : 'bg-amber-200 text-amber-900'
            }`}
          >
            {summary.uas_threshold_met
              ? 'Syarat UAS Terpenuhi'
              : `UAS < ${summary.min_uas_for_tuton ?? 30} (Tuton 0%)`}
          </span>
        </div>
      )}
      {/* Progress Penyelesaian Kelas (%) */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-extrabold text-base uppercase">
              Progress Penyelesaian Aktivitas Tuton
            </h2>
          </div>
          <span className="font-mono text-sm font-extrabold text-[#DC171F]">
            {summary.progress_percent}%
          </span>
        </div>
        <div className="h-3 rounded-full bg-zinc-200 overflow-hidden">
          <div
            className="h-full bg-[#DC171F] transition-all duration-300"
            style={{ width: `${Math.min(100, summary.progress_percent)}%` }}
          />
        </div>
        <p className="text-xs text-zinc-500">
          Dihitung dari akumulasi kehadiran (Sesi 1–8), akses materi inisiasi, partisipasi forum
          diskusi sesi, dan pengumpulan tugas tutorial.
        </p>
      </div>

      {/* Ringkasan Komponen Bobot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase text-zinc-500">
            <span>Kehadiran Wajib</span>
            <span>Bobot {summary.weights.presensi}%</span>
          </div>
          <div className="font-display font-extrabold text-xl text-[#18181B]">
            {summary.attendance.percent}%
          </div>
          <div className="text-xs text-zinc-600">
            {summary.attendance.hadir_count}/{summary.attendance.total_sesi_wajib} sesi pertemuan
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase text-zinc-500">
            <span>Diskusi &amp; Forum Sesi</span>
            <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="font-display font-extrabold text-xl text-[#18181B]">
            {isUtTuton
              ? summary.discussions.avg_score ?? 0
              : `${summary.materials.accessed_count}/${summary.materials.total_materials} Materi`}
          </div>
          <div className="text-xs text-zinc-600">
            Forum Sesi: {summary.discussions.replied_count}/{summary.discussions.total_forum_sesi}{' '}
            diikuti{isUtTuton ? ` • Dinilai: ${summary.discussions.graded_count ?? 0}` : ''}
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase text-zinc-500">
            <span>Tugas Tutorial</span>
            <span>Bobot {summary.weights.tugas}%</span>
          </div>
          <div className="font-display font-extrabold text-xl text-[#18181B]">
            {summary.tugas.avg_score}
          </div>
          <div className="text-xs text-zinc-600">
            Dinilai {summary.tugas.graded_count}/{summary.tugas.total_tugas} tugas (kumpul{' '}
            {summary.tugas.submitted_count})
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase text-zinc-500">
            <span>UTS &amp; UAS</span>
            <span>
              Bobot {summary.weights.uts}% / {summary.weights.uas}%
            </span>
          </div>
          <div className="font-display font-extrabold text-xl text-[#18181B]">
            {summary.exams.uts_score} / {summary.exams.uas_score}
          </div>
          <div className="text-xs text-zinc-600">
            Latihan Formatif diikuti: {summary.exams.quiz_attempted_count}x
          </div>
        </div>
      </div>

      {/* Kartu Status Nilai Akhir vs Progres Sementara */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 space-y-3 ${
          isFinal ? 'bg-emerald-50 border-emerald-200' : 'bg-[#F7F5F0] border-zinc-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isFinal ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
            ) : (
              <Award className="w-5 h-5 text-amber-700" />
            )}
            <h3 className="font-display font-extrabold text-base uppercase">
              {isFinal ? 'Nilai Akhir Resmi (Telah Difinalisasi)' : 'Progres Nilai Sementara (Berjalan)'}
            </h3>
          </div>
          <span
            className={`font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full ${
              isFinal
                ? 'bg-emerald-700 text-white'
                : 'bg-amber-100 text-amber-900 border border-amber-300'
            }`}
          >
            {isFinal ? 'Final' : 'Estimasi Berjalan'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1 text-xs">
          <div>
            <div className="font-mono text-[10px] uppercase text-zinc-500">Skor Total</div>
            <div className="font-display font-extrabold text-2xl text-[#18181B]">
              {summary.nilai_akhir ? summary.nilai_akhir.skor_total : summary.progres_sementara.skor_total}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase text-zinc-500">Nilai Huruf</div>
            <div className="font-display font-extrabold text-2xl text-[#DC171F]">
              {summary.nilai_akhir ? summary.nilai_akhir.nilai_huruf : summary.progres_sementara.nilai_huruf}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase text-zinc-500">Bobot Mutu</div>
            <div className="font-display font-extrabold text-2xl text-[#18181B]">
              {summary.nilai_akhir ? summary.nilai_akhir.bobot_mutu : summary.progres_sementara.bobot_mutu}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase text-zinc-500">Status Kelulusan</div>
            <div className="font-bold text-sm mt-1">
              {(summary.nilai_akhir ? summary.nilai_akhir.is_lulus : summary.progres_sementara.is_lulus)
                ? 'Memenuhi Syarat Lulus'
                : 'Belum Memenuhi Batas Lulus'}
            </div>
          </div>
        </div>

        <div className="text-[11px] text-zinc-600 flex items-center gap-1.5 pt-1">
          {isFinal ? (
            <>
              <ClipboardCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Nilai ini telah dikunci oleh dosen pengampu dan masuk ke transkrip LKAM.</span>
            </>
          ) : (
            <>
              <BookOpen className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                Perkiraan nilai berdasarkan aktivitas saat ini. Nilai resmi menunggu rekap &amp;
                finalisasi dosen pengampu.
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
