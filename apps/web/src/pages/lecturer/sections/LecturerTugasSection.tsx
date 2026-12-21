import { GradeTugasSchema } from '@mystiepi/shared';
import { Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { LecturerCreateTugasModal } from '../../../components/lecturer/LecturerCreateTugasModal';
import { PortalPaginationBar } from '../../../components/ui/PortalPaginationBar';
import { downloadAuthenticatedFile } from '../../../lib/api';
import { lecturerApi, type TugasSubmissionAdminItem } from '../../../lib/lecturerApi';
import type { TugasItem } from '../../../lib/studentApi';
import { validateWithSchema } from '../../../lib/validation';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerTugasSection() {
  const { kelasId, sesiList, setError, setNotice } = useLecturerClassContext();

  const [tugasList, setTugasList] = useState<TugasItem[]>([]);
  const [selectedTugasId, setSelectedTugasId] = useState('');
  const [submissions, setSubmissions] = useState<TugasSubmissionAdminItem[]>([]);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [subSearch, setSubSearch] = useState('');
  const [subPage, setSubPage] = useState(1);
  const subPageSize = 8;

  const [gradeInputs, setGradeInputs] = useState<
    Record<string, { nilai: string; feedback: string; status: 'graded' | 'revision_needed' }>
  >({});

  const loadTugas = useCallback(async () => {
    try {
      const res = await lecturerApi.listTugasByKelas(kelasId);
      setTugasList(res.data);
      if (res.data.length > 0 && !selectedTugasId) {
        setSelectedTugasId(res.data[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar tugas');
    }
  }, [kelasId, selectedTugasId, setError]);

  useEffect(() => {
    void loadTugas();
  }, [loadTugas]);

  useEffect(() => {
    if (!selectedTugasId) return;
    setSubPage(1);
    void lecturerApi
      .listSubmissionsByTugas(selectedTugasId)
      .then((res) => setSubmissions(res.data))
      .catch((err) => {
        setSubmissions([]);
        setError(err instanceof Error ? err.message : 'Gagal memuat daftar pengumpulan tugas');
      });
  }, [selectedTugasId, setError]);

  const handleGradeSubmission = async (
    sub: { id: string; nilai: string | number | null; feedbackDosen: string | null }
  ) => {
    const draft = gradeInputs[sub.id];
    const status = draft?.status ?? 'graded';
    const rawNilai = draft?.nilai ?? (sub.nilai !== null ? String(sub.nilai) : '80');
    const rawFeedback = draft?.feedback ?? sub.feedbackDosen ?? '';
    const parsed = validateWithSchema(GradeTugasSchema, {
      status,
      ...(status === 'graded' ? { nilai: Number(rawNilai) } : {}),
      ...(rawFeedback.trim() ? { feedback_dosen: rawFeedback.trim() } : {}),
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    setGradingId(sub.id);
    try {
      await lecturerApi.gradeSubmission(sub.id, parsed.data);
      setNotice('Nilai tugas mahasiswa berhasil disimpan.');
      const res = await lecturerApi.listSubmissionsByTugas(selectedTugasId);
      setSubmissions(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menilai tugas mahasiswa');
    } finally {
      setGradingId(null);
    }
  };

  const selectedTugas = tugasList.find((t) => t.id === selectedTugasId);
  const filteredSubmissions = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return submissions;
    return submissions.filter(
      (s) =>
        s.mahasiswa.user.namaLengkap.toLowerCase().includes(q) ||
        s.mahasiswa.nim.toLowerCase().includes(q)
    );
  }, [submissions, subSearch]);
  const pagedSubmissions = filteredSubmissions.slice(
    (subPage - 1) * subPageSize,
    subPage * subPageSize
  );

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-lg uppercase">
            Tugas &amp; Koreksi Mahasiswa ({tugasList.length} Tugas)
          </h2>
          <p className="text-xs text-zinc-500">
            Pilih tugas untuk mengoreksi pengumpulan, atau buat tugas baru untuk kelas ini.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Buat Tugas Baru
        </button>
      </div>

      <LecturerCreateTugasModal
        open={createModalOpen}
        kelasId={kelasId}
        sesiList={sesiList}
        onClose={() => setCreateModalOpen(false)}
        onError={setError}
        onNotice={setNotice}
        onCreated={loadTugas}
      />

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedTugasId}
            onChange={(e) => setSelectedTugasId(e.target.value)}
            className="flex-1 min-w-[240px] px-4 py-2.5 rounded-xl bg-white border border-zinc-300 text-xs font-bold"
          >
          <option value="">-- Pilih Tugas untuk Dikoreksi --</option>
          {tugasList.map((t) => {
            const sesi = sesiList.find((s) => s.id === t.sesiId);
            return (
              <option key={t.id} value={t.id}>
                {sesi ? `[Pertemuan ${sesi.pertemuanKe}] ` : '[Umum] '}
                {t.judul}
              </option>
            );
          })}
        </select>
        {submissions.length > 0 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={subSearch}
              onChange={(e) => {
                setSubSearch(e.target.value);
                setSubPage(1);
              }}
              placeholder="Cari nama / NIM..."
              className="pl-8 pr-3 py-2.5 rounded-xl bg-white border border-zinc-300 text-xs w-56"
            />
          </div>
        )}
        </div>

        {selectedTugas && (
          <div className="bg-[#F7F5F0] border border-zinc-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-zinc-600">
              Batas Waktu: {new Date(selectedTugas.deadlineAt).toLocaleString('id-ID')}
              {selectedTugas.allowLate && selectedTugas.hardCutoffAt
                ? ` • Batas Akhir: ${new Date(selectedTugas.hardCutoffAt).toLocaleString('id-ID')}`
                : ''}
            </span>
            {selectedTugas.lampiranUrl && (
              <button
                type="button"
                onClick={() =>
                  void downloadAuthenticatedFile(
                    selectedTugas.lampiranUrl!,
                    `lampiran-${selectedTugas.judul}`
                  )
                }
                className="font-mono font-bold text-[#DC171F] hover:underline cursor-pointer"
              >
                Unduh Lampiran Soal
              </button>
            )}
          </div>
        )}

        {filteredSubmissions.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada tugas yang dikumpulkan mahasiswa.</p>
        ) : (
          <div className="space-y-3">
            {pagedSubmissions.map((sub) => (
            <div
              key={sub.id}
              className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <strong>{sub.mahasiswa.user.namaLengkap}</strong> ({sub.mahasiswa.nim})
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void downloadAuthenticatedFile(sub.fileUrl, `tugas-${sub.mahasiswa.nim}`)
                  }
                  className="font-mono font-bold text-[#DC171F] hover:underline cursor-pointer"
                >
                  Unduh Berkas
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Status penilaian tugas"
                  value={gradeInputs[sub.id]?.status ?? 'graded'}
                  onChange={(e) =>
                    setGradeInputs((p) => ({
                      ...p,
                      [sub.id]: {
                        status: e.target.value as 'graded' | 'revision_needed',
                        nilai: p[sub.id]?.nilai ?? (sub.nilai !== null ? String(sub.nilai) : ''),
                        feedback: p[sub.id]?.feedback ?? sub.feedbackDosen ?? '',
                      },
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                >
                  <option value="graded">Nilai Final</option>
                  <option value="revision_needed">Minta Revisi</option>
                </select>
                {(gradeInputs[sub.id]?.status ?? 'graded') === 'graded' && (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Nilai (0-100)"
                    value={gradeInputs[sub.id]?.nilai ?? sub.nilai ?? ''}
                    onChange={(e) =>
                      setGradeInputs((p) => ({
                        ...p,
                        [sub.id]: {
                          status: p[sub.id]?.status ?? 'graded',
                          nilai: e.target.value,
                          feedback: p[sub.id]?.feedback ?? sub.feedbackDosen ?? '',
                        },
                      }))
                    }
                    className="w-28 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                  />
                )}
                <input
                  type="text"
                  placeholder="Catatan dosen..."
                  value={gradeInputs[sub.id]?.feedback ?? sub.feedbackDosen ?? ''}
                  onChange={(e) =>
                    setGradeInputs((p) => ({
                      ...p,
                      [sub.id]: {
                        status: p[sub.id]?.status ?? 'graded',
                        nilai: p[sub.id]?.nilai ?? (sub.nilai !== null ? String(sub.nilai) : ''),
                        feedback: e.target.value,
                      },
                    }))
                  }
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                />
                <button
                  type="button"
                  disabled={gradingId === sub.id}
                  onClick={() => void handleGradeSubmission(sub)}
                  className="px-4 py-1.5 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer disabled:opacity-50"
                >
                  {gradingId === sub.id ? 'Menyimpan...' : 'Simpan Nilai'}
                </button>
              </div>
            </div>
          ))}
            <PortalPaginationBar
              page={subPage}
              pageSize={subPageSize}
              totalItems={filteredSubmissions.length}
              onPageChange={setSubPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
