import { Lock, Save, Search, Star } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toLocalInputValue } from '../../lib/dateTime';
import {
  lecturerApi,
  type DiscussionGradingParticipantsResponse,
} from '../../lib/lecturerApi';
import { PortalPaginationBar } from '../ui/PortalPaginationBar';

interface LecturerForumGradingPanelProps {
  kelasId: string;
  discussionId: string;
  onUpdated: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function LecturerForumGradingPanel({
  kelasId,
  discussionId,
  onUpdated,
  onError,
  onNotice,
}: LecturerForumGradingPanelProps) {
  const [data, setData] = useState<DiscussionGradingParticipantsResponse | null>(null);
  const [lockAtInput, setLockAtInput] = useState('');
  const [scoresDraft, setScoresDraft] = useState<
    Record<string, { nilai: string; feedback: string }>
  >({});
  const [loading, setLoading] = useState(true);
  const [savingScores, setSavingScores] = useState(false);
  const [savingDeadline, setSavingDeadline] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filteredParticipants = useMemo(() => {
    const list = data?.participants ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) => p.nama_lengkap.toLowerCase().includes(q) || p.nim.toLowerCase().includes(q)
    );
  }, [data, search]);

  const pagedParticipants = filteredParticipants.slice((page - 1) * pageSize, page * pageSize);

  const loadPanel = useCallback(async () => {
    if (!discussionId) return;
    setLoading(true);
    try {
      const res = await lecturerApi.getDiscussionScores(kelasId, discussionId);
      setData(res.data);
      setLockAtInput(toLocalInputValue(res.data.discussion.lockAt));
      const next: Record<string, { nilai: string; feedback: string }> = {};
      for (const p of res.data.participants) {
        next[p.enrollment_id] = {
          nilai: p.nilai !== null ? String(p.nilai) : '',
          feedback: p.feedback_dosen ?? '',
        };
      }
      setScoresDraft(next);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat penilaian diskusi forum');
    } finally {
      setLoading(false);
    }
  }, [kelasId, discussionId, onError]);

  useEffect(() => {
    void loadPanel();
  }, [loadPanel]);

  const handleSaveDeadline = async (clear = false) => {
    setSavingDeadline(true);
    onError(null);
    onNotice(null);
    try {
      await lecturerApi.updateDiscussion(discussionId, {
        lock_at: clear ? null : lockAtInput ? new Date(lockAtInput) : new Date(),
      });
      onNotice(clear ? 'Tenggat diskusi dibuka kembali.' : 'Tenggat lock forum diskusi disimpan.');
      await loadPanel();
      await onUpdated();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan tenggat forum');
    } finally {
      setSavingDeadline(false);
    }
  };

  const handleSaveScores = async () => {
    if (!data) return;
    const rows = Object.entries(scoresDraft)
      .filter(([, v]) => v.nilai.trim() !== '')
      .map(([enrollment_id, v]) => ({
        enrollment_id,
        nilai: Number(v.nilai),
        ...(v.feedback.trim() ? { feedback_dosen: v.feedback.trim() } : {}),
      }));
    if (rows.length === 0) {
      onError('Isi minimal satu nilai diskusi mahasiswa (0–100) sebelum menyimpan.');
      return;
    }
    setSavingScores(true);
    onError(null);
    onNotice(null);
    try {
      await lecturerApi.saveDiscussionScores(kelasId, discussionId, { scores: rows });
      onNotice(`Berhasil menyimpan nilai forum untuk ${rows.length} mahasiswa.`);
      await loadPanel();
      await onUpdated();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan nilai forum diskusi');
    } finally {
      setSavingScores(false);
    }
  };

  if (!discussionId) return null;

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-[#DC171F]" />
          <h3 className="font-display font-extrabold text-base uppercase">
            Pengaturan Tenggat &amp; Penilaian Diskusi Forum
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="datetime-local"
            aria-label="Tenggat Lock Forum"
            value={lockAtInput}
            onChange={(e) => setLockAtInput(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-zinc-300 bg-[#F7F5F0] text-xs"
          />
          <button
            type="button"
            disabled={savingDeadline}
            onClick={() => void handleSaveDeadline(false)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
          >
            <Lock className="w-3 h-3" /> Set Tenggat
          </button>
          {data?.discussion.lockAt && (
            <button
              type="button"
              disabled={savingDeadline}
              onClick={() => void handleSaveDeadline(true)}
              className="px-3 py-1.5 rounded-full border border-zinc-300 font-mono text-[10px] font-bold uppercase text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            >
              Buka Kunci
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-4 text-xs font-mono text-zinc-500">Memuat daftar partisipasi...</div>
      ) : !data || data.participants.length === 0 ? (
        <div className="p-4 text-xs text-zinc-500">Belum ada mahasiswa terdaftar di kelas ini.</div>
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari NIM / nama..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs w-48"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#F7F5F0] font-mono text-[10px] uppercase text-zinc-600">
                <tr>
                  <th className="p-2.5">Mahasiswa</th>
                  <th className="p-2.5">Tanggapan</th>
                  <th className="p-2.5">Cuplikan Diskusi</th>
                  <th className="p-2.5 w-24">Nilai (0–100)</th>
                  <th className="p-2.5">Catatan Tutor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {pagedParticipants.map((p) => {
                  const draft = scoresDraft[p.enrollment_id] ?? { nilai: '', feedback: '' };
                  return (
                    <tr key={p.enrollment_id}>
                      <td className="p-2.5">
                        <div className="font-bold text-[#18181B]">{p.nama_lengkap}</div>
                        <div className="font-mono text-[10px] text-zinc-500">{p.nim}</div>
                      </td>
                      <td className="p-2.5 font-mono">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.reply_count > 0
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-zinc-100 text-zinc-500'
                          }`}
                        >
                          {p.reply_count}x balas
                        </span>
                      </td>
                      <td className="p-2.5 text-zinc-600 max-w-xs truncate">
                        {p.last_message ?? '-'}
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Nilai forum ${p.nim}`}
                          value={draft.nilai}
                          onChange={(e) =>
                            setScoresDraft((prev) => ({
                              ...prev,
                              [p.enrollment_id]: { ...draft, nilai: e.target.value },
                            }))
                          }
                          className="w-20 px-2.5 py-1.5 rounded-lg border border-zinc-300 bg-[#F7F5F0] font-mono"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={draft.feedback}
                          onChange={(e) =>
                            setScoresDraft((prev) => ({
                              ...prev,
                              [p.enrollment_id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          placeholder="Catatan singkat..."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 bg-[#F7F5F0]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PortalPaginationBar
            page={page}
            pageSize={pageSize}
            totalItems={filteredParticipants.length}
            onPageChange={setPage}
          />

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingScores}
              onClick={() => void handleSaveScores()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingScores ? 'Menyimpan...' : 'Simpan Nilai Forum'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
