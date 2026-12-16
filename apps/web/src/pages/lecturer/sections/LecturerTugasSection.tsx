import { CreateTugasSchema, GradeTugasSchema } from '@mystiepi/shared';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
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

  const [tugasSesiId, setTugasSesiId] = useState('');
  const [tugasJudul, setTugasJudul] = useState('');
  const [tugasInstruksi, setTugasInstruksi] = useState('');
  const [tugasDeadline, setTugasDeadline] = useState('');
  const [tugasAllowLate, setTugasAllowLate] = useState(false);
  const [tugasHardCutoff, setTugasHardCutoff] = useState('');
  const [tugasAttachmentFile, setTugasAttachmentFile] = useState<File | null>(null);
  const [tugasUploading, setTugasUploading] = useState(false);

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
    void lecturerApi
      .listSubmissionsByTugas(selectedTugasId)
      .then((res) => setSubmissions(res.data))
      .catch(() => setSubmissions([]));
  }, [selectedTugasId]);

  const handleCreateTugas = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    let lampiranUrl: string | undefined;
    if (tugasAttachmentFile) {
      setTugasUploading(true);
      try {
        const uploaded = await lecturerApi.uploadTugasAttachment(tugasAttachmentFile);
        lampiranUrl = uploaded.data.file_url;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal mengunggah lampiran tugas');
        setTugasUploading(false);
        return;
      }
      setTugasUploading(false);
    }

    const parsed = validateWithSchema(CreateTugasSchema, {
      sesi_id: tugasSesiId || undefined,
      judul: tugasJudul,
      instruksi: tugasInstruksi,
      lampiran_url: lampiranUrl,
      deadline_at: tugasDeadline,
      allow_late: tugasAllowLate,
      hard_cutoff_at: tugasAllowLate && tugasHardCutoff ? tugasHardCutoff : undefined,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }

    try {
      await lecturerApi.createTugas(kelasId, parsed.data);
      setNotice('Tugas baru berhasil dipublikasikan.');
      setTugasSesiId('');
      setTugasJudul('');
      setTugasInstruksi('');
      setTugasDeadline('');
      setTugasAllowLate(false);
      setTugasHardCutoff('');
      setTugasAttachmentFile(null);
      await loadTugas();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat tugas');
    }
  };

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
    try {
      await lecturerApi.gradeSubmission(sub.id, parsed.data);
      setNotice('Nilai tugas mahasiswa berhasil disimpan.');
      const res = await lecturerApi.listSubmissionsByTugas(selectedTugasId);
      setSubmissions(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menilai tugas mahasiswa');
    }
  };

  const selectedTugas = tugasList.find((t) => t.id === selectedTugasId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5">
        <form
          onSubmit={handleCreateTugas}
          className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
        >
          <h2 className="font-display font-extrabold text-lg uppercase">Buat Tugas Baru</h2>
          <div>
            <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
              Tautkan ke Pertemuan (Opsional)
            </label>
            <select
              value={tugasSesiId}
              onChange={(e) => setTugasSesiId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="">Tugas Umum Kelas (Tanpa Sesi)</option>
              {sesiList.map((s) => (
                <option key={s.id} value={s.id}>
                  Pertemuan {s.pertemuanKe}: {s.judul}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={tugasJudul}
            onChange={(e) => setTugasJudul(e.target.value)}
            placeholder="Judul tugas..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <textarea
            required
            rows={3}
            value={tugasInstruksi}
            onChange={(e) => setTugasInstruksi(e.target.value)}
            placeholder="Instruksi pengerjaan..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <div>
            <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
              Lampiran Soal / Modul Tugas (Opsional)
            </label>
            <input
              type="file"
              onChange={(e) => setTugasAttachmentFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-zinc-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-zinc-200 file:text-xs file:font-bold"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
              Batas Waktu Utama
            </label>
            <input
              type="datetime-local"
              required
              value={tugasDeadline}
              onChange={(e) => setTugasDeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={tugasAllowLate}
              onChange={(e) => setTugasAllowLate(e.target.checked)}
              className="rounded border-zinc-300"
            />
            Izinkan pengumpulan terlambat
          </label>
          {tugasAllowLate && (
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Batas Akhir Terlambat (Opsional)
              </label>
              <input
                type="datetime-local"
                value={tugasHardCutoff}
                onChange={(e) => setTugasHardCutoff(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
          )}
          <button
            type="submit"
            disabled={tugasUploading}
            className="px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            {tugasUploading ? 'Mengunggah...' : 'Publikasikan Tugas'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <select
          value={selectedTugasId}
          onChange={(e) => setSelectedTugasId(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-white border border-zinc-300 text-xs font-bold"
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

        {submissions.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada tugas yang dikumpulkan mahasiswa.</p>
        ) : (
          submissions.map((sub) => (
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
                  onClick={() => void handleGradeSubmission(sub)}
                  className="px-4 py-1.5 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
                >
                  Simpan Nilai
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
