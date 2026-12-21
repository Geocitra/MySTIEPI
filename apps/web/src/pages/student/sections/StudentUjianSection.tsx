import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentApi, type ExamItem } from '../../../lib/studentApi';
import { formatExamType } from '../../../lib/uiLabels';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentUjianSection() {
  const { kelasId, setError } = useStudentClassContext();
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'tryout' | 'official'>('ALL');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    void studentApi
      .listExamsByKelas(kelasId)
      .then((res) => setExams(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat jadwal ujian'));
  }, [kelasId, setError]);

  const filteredExams = useMemo(() => {
    if (filter === 'tryout') return exams.filter((e) => e.jenis === 'tryout');
    if (filter === 'official') return exams.filter((e) => e.jenis !== 'tryout');
    return exams;
  }, [exams, filter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'ALL', label: `Semua (${exams.length})` },
              {
                key: 'tryout',
                label: `Try Out & Simulasi (${exams.filter((e) => e.jenis === 'tryout').length})`,
              },
              {
                key: 'official',
                label: `Ujian Resmi (${exams.filter((e) => e.jenis !== 'tryout').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                filter === tab.key
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="font-mono text-[10px] text-zinc-500 uppercase">
          Try Out tidak memengaruhi nilai akhir
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredExams.length === 0 ? (
          <p className="text-sm text-zinc-500">
            Belum ada jadwal ujian atau try out untuk kategori ini.
          </p>
        ) : (
          filteredExams.map((ex) => {
            const startMs = new Date(ex.windowStart).getTime();
            const endMs = new Date(ex.windowEnd).getTime();
            const isBefore = nowMs < startMs;
            const isAfter = nowMs > endMs;
            const isOpen = !isBefore && !isAfter;
            const isTryout = ex.jenis === 'tryout';

            return (
              <div
                key={ex.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        isTryout
                          ? 'bg-red-50 text-[#DC171F] border border-red-200'
                          : 'bg-[#F7F5F0] text-[#18181B]'
                      }`}
                    >
                      {isTryout ? 'SIMULASI TRY OUT' : formatExamType(ex.jenis)}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base mt-2">{ex.judul}</h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Durasi {ex.durasiMenit} menit •{' '}
                    {isBefore
                      ? `Buka ${new Date(ex.windowStart).toLocaleString('id-ID')}`
                      : `Tutup ${new Date(ex.windowEnd).toLocaleString('id-ID')}`}
                  </p>
                </div>
                {isOpen ? (
                  <Link
                    to={`/ujian/${ex.id}`}
                    className={`px-4 py-2.5 rounded-full font-mono text-xs font-bold uppercase shrink-0 ${
                      isTryout
                        ? 'bg-[#DC171F] text-white hover:bg-red-700'
                        : 'bg-[#18181B] text-white hover:bg-zinc-800'
                    }`}
                  >
                    {isTryout ? 'Mulai Try Out' : 'Mulai Ujian'}
                  </Link>
                ) : (
                  <span className="px-4 py-2.5 rounded-full bg-zinc-100 text-zinc-500 font-mono text-xs font-bold uppercase shrink-0">
                    {isBefore ? 'Belum Dibuka' : 'Sudah Ditutup'}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
