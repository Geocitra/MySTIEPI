import { CheckCircle2, Eye, FileQuestion, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  lecturerApi,
  type ExamAttemptAdminItem,
  type ExamAttemptReviewDetail,
  type LecturerBankSoalItem,
} from '../../lib/lecturerApi';
import type { ExamItem } from '../../lib/studentApi';
import { formatExamAttemptStatus, formatSoalType } from '../../lib/uiLabels';
import { PortalPaginationBar } from '../ui/PortalPaginationBar';

interface LecturerExamResultsSectionProps {
  activeSubTab: 'ujian' | 'bank_soal';
  bankSoals: LecturerBankSoalItem[];
  exams: ExamItem[];
  selectedExamId: string;
  attempts: ExamAttemptAdminItem[];
  scoreInputs: Record<string, { score: string; note: string }>;
  busyReviewId?: string | null;
  busyDeleteSoalId?: string | null;
  onDeleteSoal: (soalId: string) => void;
  onSelectExamId: (examId: string) => void;
  onScoreInputChange: (attemptId: string, next: { score: string; note: string }) => void;
  onReviewAttempt: (attemptId: string) => void;
  onError?: (msg: string | null) => void;
}

export function LecturerExamResultsSection({
  activeSubTab,
  bankSoals,
  exams,
  selectedExamId,
  attempts,
  scoreInputs,
  busyReviewId = null,
  busyDeleteSoalId = null,
  onDeleteSoal,
  onSelectExamId,
  onScoreInputChange,
  onReviewAttempt,
  onError,
}: LecturerExamResultsSectionProps) {
  const [detailById, setDetailById] = useState<Record<string, ExamAttemptReviewDetail>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [confirmDeleteSoalId, setConfirmDeleteSoalId] = useState<string | null>(null);
  const [soalSearch, setSoalSearch] = useState('');
  const [soalPage, setSoalPage] = useState(1);
  const [attemptSearch, setAttemptSearch] = useState('');
  const [attemptPage, setAttemptPage] = useState(1);
  const pageSize = 8;

  const filteredSoals = useMemo(() => {
    const q = soalSearch.trim().toLowerCase();
    if (!q) return bankSoals;
    return bankSoals.filter((s) => s.pertanyaan.toLowerCase().includes(q));
  }, [bankSoals, soalSearch]);

  const filteredAttempts = useMemo(() => {
    const q = attemptSearch.trim().toLowerCase();
    if (!q) return attempts;
    return attempts.filter(
      (a) =>
        a.user.namaLengkap.toLowerCase().includes(q) || a.user.email.toLowerCase().includes(q)
    );
  }, [attempts, attemptSearch]);

  const pagedSoals = filteredSoals.slice((soalPage - 1) * pageSize, soalPage * pageSize);
  const pagedAttempts = filteredAttempts.slice(
    (attemptPage - 1) * pageSize,
    attemptPage * pageSize
  );

  const toggleAttemptDetail = async (attemptId: string) => {
    if (expandedId === attemptId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(attemptId);
    if (detailById[attemptId]) return;
    setLoadingDetailId(attemptId);
    try {
      const res = await lecturerApi.getExamAttemptReviewDetail(attemptId);
      setDetailById((prev) => ({ ...prev, [attemptId]: res.data }));
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Gagal memuat rincian jawaban mahasiswa');
    } finally {
      setLoadingDetailId(null);
    }
  };
  return (
    <>
      {activeSubTab === 'bank_soal' && (
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileQuestion className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-extrabold text-base uppercase">
              Bank Soal Mata Kuliah Aktif ({filteredSoals.length} soal)
            </h2>
          </div>
          {bankSoals.length > 0 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={soalSearch}
                onChange={(e) => {
                  setSoalSearch(e.target.value);
                  setSoalPage(1);
                }}
                placeholder="Cari pertanyaan..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs w-52"
              />
            </div>
          )}
        </div>
        {filteredSoals.length === 0 ? (
          <p className="text-zinc-500">Belum ada soal aktif di Bank Soal mata kuliah ini.</p>
        ) : (
          <div className="space-y-2">
            {pagedSoals.map((soal, idx) => (
              <div
                key={soal.id}
                className="p-3 rounded-xl bg-[#F7F5F0] flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                    #{(soalPage - 1) * pageSize + idx + 1} • {formatSoalType(soal.tipe)} • Bobot{' '}
                    {soal.bobotPoin}
                  </div>
                  <div className="text-zinc-800 font-medium">{soal.pertanyaan}</div>
                </div>
                {confirmDeleteSoalId === soal.id ? (
                  <div className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={busyDeleteSoalId === soal.id}
                      onClick={() => {
                        onDeleteSoal(soal.id);
                        setConfirmDeleteSoalId(null);
                      }}
                      className="px-2.5 py-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      {busyDeleteSoalId === soal.id ? '...' : 'Yakin?'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSoalId(null)}
                      className="px-2.5 py-1 rounded-full bg-white border border-zinc-300 text-zinc-600 font-mono text-[10px] font-bold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSoalId(soal.id)}
                    title="Hapus / arsipkan soal"
                    aria-label={`Hapus soal ${idx + 1}`}
                    className="p-1.5 rounded-full bg-white border border-zinc-300 text-red-600 hover:border-red-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            <PortalPaginationBar
              page={soalPage}
              pageSize={pageSize}
              totalItems={filteredSoals.length}
              onPageChange={setSoalPage}
            />
          </div>
        )}
      </div>
      )}

      {activeSubTab === 'ujian' && (
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-extrabold text-lg uppercase">
            Daftar Ujian &amp; Koreksi Jawaban Mahasiswa
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {attempts.length > 0 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={attemptSearch}
                  onChange={(e) => {
                    setAttemptSearch(e.target.value);
                    setAttemptPage(1);
                  }}
                  placeholder="Cari peserta..."
                  className="pl-8 pr-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs w-44"
                />
              </div>
            )}
            {exams.length > 0 && (
              <select
                value={selectedExamId}
                onChange={(e) => {
                  onSelectExamId(e.target.value);
                  setAttemptPage(1);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-medium"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    [{ex.jenis.toUpperCase()}] {ex.judul}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {exams.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada ujian terjadwal di kelas ini.</p>
        ) : filteredAttempts.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada mahasiswa yang mengerjakan ujian ini.</p>
        ) : (
          <div className="space-y-3">
            {pagedAttempts.map((a) => {
              const cur = scoreInputs[a.id] ?? { score: '', note: a.catatanAsesor ?? '' };
              const detail = detailById[a.id];
              const isExpanded = expandedId === a.id;
              return (
                <div
                  key={a.id}
                  className="p-4 rounded-xl bg-[#F7F5F0] border border-zinc-200 space-y-3 text-xs"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#18181B]">
                        {a.user.namaLengkap} ({a.user.email})
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                        Status: <strong>{formatExamAttemptStatus(a.status)}</strong> • Skor Saat Ini:{' '}
                        <strong>{a.skorAkhir ?? '-'}</strong>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleAttemptDetail(a.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-zinc-300 text-zinc-700 font-mono text-[11px] font-bold uppercase cursor-pointer hover:border-[#18181B]"
                      >
                        <Eye className="w-3.5 h-3.5" />{' '}
                        {isExpanded ? 'Tutup Jawaban' : 'Lihat Jawaban'}
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={1000}
                        value={cur.score}
                        onChange={(e) =>
                          onScoreInputChange(a.id, { ...cur, score: e.target.value })
                        }
                        placeholder="Poin esai"
                        className="w-24 px-3 py-1.5 rounded-lg bg-white border border-zinc-300"
                      />
                      <input
                        type="text"
                        value={cur.note}
                        onChange={(e) =>
                          onScoreInputChange(a.id, { ...cur, note: e.target.value })
                        }
                        placeholder="Catatan koreksi..."
                        className="px-3 py-1.5 rounded-lg bg-white border border-zinc-300"
                      />
                      <button
                        type="button"
                        disabled={busyReviewId === a.id}
                        onClick={() => onReviewAttempt(a.id)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                        {busyReviewId === a.id ? 'Menyimpan...' : 'Simpan Nilai'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-3 rounded-xl bg-white border border-zinc-200 space-y-2">
                      {loadingDetailId === a.id && !detail ? (
                        <p className="text-zinc-500">Memuat rincian jawaban mahasiswa...</p>
                      ) : !detail || detail.items.length === 0 ? (
                        <p className="text-zinc-500">Belum ada rincian jawaban tersimpan.</p>
                      ) : (
                        detail.items.map((item, idx) => (
                          <div key={item.soal_id} className="p-2.5 rounded-lg bg-[#F7F5F0] space-y-1">
                            <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                              Soal #{idx + 1} • {formatSoalType(item.tipe)} • Bobot {item.bobot_poin}
                            </div>
                            <div className="font-medium text-zinc-800">{item.pertanyaan}</div>
                            <div className="text-zinc-700">
                              <span className="font-semibold">Jawaban Mahasiswa:</span>{' '}
                              {item.jawaban_peserta || <em className="text-zinc-400">Kosong</em>}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <PortalPaginationBar
              page={attemptPage}
              pageSize={pageSize}
              totalItems={filteredAttempts.length}
              onPageChange={setAttemptPage}
            />
          </div>
        )}
      </div>
      )}
    </>
  );
}
