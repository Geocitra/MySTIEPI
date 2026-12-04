import {
  CreateBankSoalSchema,
  CreateExamSchema,
  GradeAssessorAttemptSchema,
  type ExamType,
  type SoalType,
} from '@mystiepi/shared';
import { CheckCircle2, FileQuestion, PlusCircle, Timer } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { lecturerApi, type ExamAttemptAdminItem } from '../../lib/lecturerApi';
import type { ExamItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

interface LecturerExamTabProps {
  kelasId: string;
  mataKuliahId: string;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function LecturerExamTab({
  kelasId,
  mataKuliahId,
  onError,
  onNotice,
}: LecturerExamTabProps) {
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [attempts, setAttempts] = useState<ExamAttemptAdminItem[]>([]);
  const [scoreInputs, setScoreInputs] = useState<Record<string, { score: string; note: string }>>(
    {}
  );

  // Bank Soal state
  const [soalTipe, setSoalTipe] = useState<SoalType>('pg');
  const [pertanyaan, setPertanyaan] = useState('');
  const [opsiA, setOpsiA] = useState('');
  const [opsiB, setOpsiB] = useState('');
  const [opsiC, setOpsiC] = useState('');
  const [opsiD, setOpsiD] = useState('');
  const [kunciJawaban, setKunciJawaban] = useState('A');
  const [bobotPoin, setBobotPoin] = useState(10);

  // Create Exam state
  const [examJenis, setExamJenis] = useState<ExamType>('quiz');
  const [examJudul, setExamJudul] = useState('');
  const [windowStart, setWindowStart] = useState('');
  const [windowEnd, setWindowEnd] = useState('');
  const [durasiMenit, setDurasiMenit] = useState(60);
  const [jumlahSoal, setJumlahSoal] = useState(5);
  const [passingGrade, setPassingGrade] = useState(70);

  const loadExams = useCallback(async () => {
    try {
      const res = await lecturerApi.listExamsByKelas(kelasId);
      setExams(res.data);
      if (res.data.length > 0 && !selectedExamId) {
        setSelectedExamId(res.data[0].id);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar ujian kelas');
    }
  }, [kelasId, selectedExamId, onError]);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  useEffect(() => {
    if (!selectedExamId) {
      setAttempts([]);
      return;
    }
    void lecturerApi
      .listExamAttempts(selectedExamId)
      .then((res) => setAttempts(res.data))
      .catch(() => setAttempts([]));
  }, [selectedExamId]);

  const handleCreateSoal = async (e: FormEvent) => {
    e.preventDefault();
    const opsiJson =
      soalTipe === 'pg'
        ? { A: opsiA.trim(), B: opsiB.trim(), C: opsiC.trim(), D: opsiD.trim() }
        : undefined;
    const parsed = validateWithSchema(CreateBankSoalSchema, {
      mata_kuliah_id: mataKuliahId,
      tipe: soalTipe,
      pertanyaan,
      ...(opsiJson ? { opsi_json: opsiJson } : {}),
      kunci_jawaban: kunciJawaban,
      bobot_poin: bobotPoin,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await lecturerApi.createBankSoal(parsed.data);
      onNotice('Soal berhasil ditambahkan ke Bank Soal mata kuliah.');
      setPertanyaan('');
      setOpsiA('');
      setOpsiB('');
      setOpsiC('');
      setOpsiD('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menambah soal');
    }
  };

  const handleCreateExam = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateExamSchema, {
      kelas_id: kelasId,
      jenis: examJenis,
      judul: examJudul,
      window_start: windowStart ? new Date(windowStart) : new Date(),
      window_end: windowEnd ? new Date(windowEnd) : new Date(Date.now() + 2 * 60 * 60 * 1000),
      durasi_menit: durasiMenit,
      jumlah_soal: jumlahSoal,
      passing_grade: passingGrade,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      const res = await lecturerApi.createExam(parsed.data);
      onNotice('Jadwal ujian kelas berhasil dibuat.');
      setExamJudul('');
      setSelectedExamId(res.data.id);
      await loadExams();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menjadwalkan ujian');
    }
  };

  const handleReviewAttempt = async (attemptId: string) => {
    const cur = scoreInputs[attemptId] ?? { score: '0', note: '' };
    const parsed = validateWithSchema(GradeAssessorAttemptSchema, {
      manual_score_points: Number(cur.score),
      catatan_asesor: cur.note || undefined,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await lecturerApi.reviewAssessorAttempt(attemptId, parsed.data);
      onNotice('Skor koreksi esai/ujian berhasil disimpan.');
      const res = await lecturerApi.listExamAttempts(selectedExamId);
      setAttempts(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan koreksi ujian');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Tambah Bank Soal */}
        <form
          onSubmit={handleCreateSoal}
          className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <FileQuestion className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-lg uppercase">
              Tambah Soal ke Bank Soal MK
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <select
              value={soalTipe}
              onChange={(e) => {
                const next = e.target.value as SoalType;
                setSoalTipe(next);
                setKunciJawaban(next === 'pg' ? 'A' : '');
              }}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="pg">Pilihan Ganda (PG)</option>
              <option value="esai">Esai (Koreksi Manual)</option>
              <option value="studi_kasus">Studi Kasus</option>
            </select>
            <input
              type="number"
              min={1}
              max={100}
              value={bobotPoin}
              onChange={(e) => setBobotPoin(Number(e.target.value))}
              placeholder="Bobot poin"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>

          <textarea
            required
            rows={2}
            value={pertanyaan}
            onChange={(e) => setPertanyaan(e.target.value)}
            placeholder="Tulis pertanyaan ujian (min. 5 karakter)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />

          {soalTipe === 'pg' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={opsiA}
                onChange={(e) => setOpsiA(e.target.value)}
                placeholder="Opsi A"
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
              <input
                type="text"
                required
                value={opsiB}
                onChange={(e) => setOpsiB(e.target.value)}
                placeholder="Opsi B"
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
              <input
                type="text"
                required
                value={opsiC}
                onChange={(e) => setOpsiC(e.target.value)}
                placeholder="Opsi C"
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
              <input
                type="text"
                required
                value={opsiD}
                onChange={(e) => setOpsiD(e.target.value)}
                placeholder="Opsi D"
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
          )}

          {soalTipe === 'pg' ? (
            <select
              value={kunciJawaban}
              onChange={(e) => setKunciJawaban(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="A">Kunci Jawaban: A</option>
              <option value="B">Kunci Jawaban: B</option>
              <option value="C">Kunci Jawaban: C</option>
              <option value="D">Kunci Jawaban: D</option>
            </select>
          ) : (
            <input
              type="text"
              required
              value={kunciJawaban}
              onChange={(e) => setKunciJawaban(e.target.value)}
              placeholder="Pedoman / kata kunci jawaban esai..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> Simpan ke Bank Soal
          </button>
        </form>

        {/* Form Jadwalkan Ujian */}
        <form
          onSubmit={handleCreateExam}
          className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-lg uppercase">
              Jadwalkan Ujian Kelas (Quiz / UTS / UAS)
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <select
              value={examJenis}
              onChange={(e) => setExamJenis(e.target.value as ExamType)}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="quiz">Quiz</option>
              <option value="uts">UTS</option>
              <option value="uas">UAS</option>
            </select>
            <input
              type="text"
              required
              value={examJudul}
              onChange={(e) => setExamJudul(e.target.value)}
              placeholder="Judul ujian..."
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Waktu Buka Ujian
              </label>
              <input
                type="datetime-local"
                required
                value={windowStart}
                onChange={(e) => setWindowStart(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Waktu Tutup Ujian
              </label>
              <input
                type="datetime-local"
                required
                value={windowEnd}
                onChange={(e) => setWindowEnd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-mono text-[10px] text-zinc-500 mb-1">Durasi (mnt)</label>
              <input
                type="number"
                min={5}
                max={360}
                value={durasiMenit}
                onChange={(e) => setDurasiMenit(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] text-zinc-500 mb-1">Jumlah Soal</label>
              <input
                type="number"
                min={1}
                max={200}
                value={jumlahSoal}
                onChange={(e) => setJumlahSoal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] text-zinc-500 mb-1">Passing Grade</label>
              <input
                type="number"
                min={0}
                max={100}
                value={passingGrade}
                onChange={(e) => setPassingGrade(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase hover:bg-blue-700 cursor-pointer"
          >
            Publikasikan Ujian
          </button>
        </form>
      </div>

      {/* Daftar Ujian & Koreksi Attempt */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-extrabold text-lg uppercase">
            Daftar Ujian &amp; Koreksi Jawaban Mahasiswa
          </h2>
          {exams.length > 0 && (
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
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

        {exams.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada ujian terjadwal di kelas ini.</p>
        ) : attempts.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada mahasiswa yang mengerjakan ujian ini.</p>
        ) : (
          <div className="space-y-3">
            {attempts.map((a) => {
              const cur = scoreInputs[a.id] ?? { score: '', note: a.catatanAsesor ?? '' };
              return (
                <div
                  key={a.id}
                  className="p-4 rounded-xl bg-[#F7F5F0] border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#18181B]">
                      {a.user.namaLengkap} ({a.user.email})
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                      Status: <strong className="uppercase">{a.status}</strong> • Skor Saat Ini:{' '}
                      <strong>{a.skorAkhir ?? '-'}</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={cur.score}
                      onChange={(e) =>
                        setScoreInputs((prev) => ({
                          ...prev,
                          [a.id]: { ...cur, score: e.target.value },
                        }))
                      }
                      placeholder="Poin esai"
                      className="w-24 px-3 py-1.5 rounded-lg bg-white border border-zinc-300"
                    />
                    <input
                      type="text"
                      value={cur.note}
                      onChange={(e) =>
                        setScoreInputs((prev) => ({
                          ...prev,
                          [a.id]: { ...cur, note: e.target.value },
                        }))
                      }
                      placeholder="Catatan koreksi..."
                      className="px-3 py-1.5 rounded-lg bg-white border border-zinc-300"
                    />
                    <button
                      type="button"
                      onClick={() => void handleReviewAttempt(a.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[11px] font-bold uppercase cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Simpan Nilai
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
