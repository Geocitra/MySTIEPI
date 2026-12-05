import {
  CreateBankSoalSchema,
  CreateExamSchema,
  type ExamType,
  type SoalType,
} from '@mystiepi/shared';
import { Award, FileQuestion, PlusCircle, Timer, Trash2, Users } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  adminApi,
  type AdminBankSoalItem,
  type AdminExamAttemptItem,
  type AdminSkemaItem,
} from '../../lib/adminApi';
import type { SkemaEnrollmentItem } from '../../lib/lecturerApi';
import type { ExamItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminAcademyExamTabProps {
  skemas: AdminSkemaItem[];
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminAcademyExamTab({ skemas, onError, onNotice }: AdminAcademyExamTabProps) {
  const [selectedSkemaId, setSelectedSkemaId] = useState(skemas[0]?.id ?? '');
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [bankSoals, setBankSoals] = useState<AdminBankSoalItem[]>([]);
  const [enrollments, setEnrollments] = useState<SkemaEnrollmentItem[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [examAttempts, setExamAttempts] = useState<AdminExamAttemptItem[]>([]);

  // Bank Soal state
  const [soalTipe, setSoalTipe] = useState<SoalType>('pg');
  const [pertanyaan, setPertanyaan] = useState('');
  const [opsiA, setOpsiA] = useState('');
  const [opsiB, setOpsiB] = useState('');
  const [opsiC, setOpsiC] = useState('');
  const [opsiD, setOpsiD] = useState('');
  const [kunciJawaban, setKunciJawaban] = useState('A');
  const [bobotPoin, setBobotPoin] = useState(10);

  // Exam state
  const [examJenis, setExamJenis] = useState<ExamType>('sertifikasi');
  const [examJudul, setExamJudul] = useState('');
  const [windowStart, setWindowStart] = useState('');
  const [windowEnd, setWindowEnd] = useState('');
  const [durasiMenit, setDurasiMenit] = useState(90);
  const [jumlahSoal, setJumlahSoal] = useState(5);
  const [passingGrade, setPassingGrade] = useState(75);

  useEffect(() => {
    if (skemas.length > 0 && !skemas.some((s) => s.id === selectedSkemaId)) {
      setSelectedSkemaId(skemas[0].id);
    }
  }, [skemas, selectedSkemaId]);

  const loadSkemaDetails = useCallback(async () => {
    if (!selectedSkemaId) return;
    try {
      const [exRes, enrRes, soalRes] = await Promise.all([
        adminApi.listExamsBySkema(selectedSkemaId),
        adminApi.listSkemaEnrollments(selectedSkemaId),
        adminApi.listBankSoalsBySkema(selectedSkemaId),
      ]);
      setExams(exRes.data);
      setEnrollments(enrRes.data);
      setBankSoals(soalRes.data);
      setSelectedExamId(null);
      setExamAttempts([]);
    } catch {
      setExams([]);
      setEnrollments([]);
      setBankSoals([]);
    }
  }, [selectedSkemaId]);

  const handleLoadAttempts = async (examId: string) => {
    setSelectedExamId(examId);
    try {
      const res = await adminApi.listExamAttempts(examId);
      setExamAttempts(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat attempt ujian');
    }
  };

  const handleDeleteSoal = async (soalId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.deleteBankSoal(soalId);
      onNotice('Soal berhasil dihapus dari Bank Soal.');
      await loadSkemaDetails();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus soal');
    }
  };

  const handleIssueCert = async (attemptId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.issueCertificate(attemptId);
      onNotice('Sertifikat berhasil diterbitkan untuk peserta ini.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menerbitkan sertifikat');
    }
  };

  useEffect(() => {
    void loadSkemaDetails();
  }, [loadSkemaDetails]);

  const handleCreateSoal = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSkemaId) return;
    const opsiJson =
      soalTipe === 'pg'
        ? { A: opsiA.trim(), B: opsiB.trim(), C: opsiC.trim(), D: opsiD.trim() }
        : undefined;
    const parsed = validateWithSchema(CreateBankSoalSchema, {
      skema_id: selectedSkemaId,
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
      await adminApi.createBankSoal(parsed.data);
      onNotice('Soal berhasil ditambahkan ke Bank Soal skema.');
      setPertanyaan('');
      setOpsiA('');
      setOpsiB('');
      setOpsiC('');
      setOpsiD('');
      await loadSkemaDetails();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menambah soal skema');
    }
  };

  const handleCreateExam = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSkemaId) return;
    const parsed = validateWithSchema(CreateExamSchema, {
      skema_id: selectedSkemaId,
      jenis: examJenis,
      judul: examJudul,
      window_start: windowStart ? new Date(windowStart) : new Date(),
      window_end: windowEnd ? new Date(windowEnd) : new Date(Date.now() + 3 * 60 * 60 * 1000),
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
      await adminApi.createExam(parsed.data);
      onNotice('Jadwal ujian sertifikasi / tryout skema berhasil dibuat.');
      setExamJudul('');
      await loadSkemaDetails();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat ujian skema');
    }
  };

  if (skemas.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 text-sm text-zinc-500">
        Buat minimal satu skema Pelatihan atau Sertifikasi LSP terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-xs font-bold uppercase text-zinc-600">
          Pilih Skema Target:
        </span>
        <select
          value={selectedSkemaId}
          onChange={(e) => setSelectedSkemaId(e.target.value)}
          className="flex-1 max-w-xl px-3.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-bold"
        >
          {skemas.map((s) => (
            <option key={s.id} value={s.id}>
              [{s.programKind} • {s.deliveryMode}] {s.namaSkema}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreateSoal}
          className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs"
        >
          <div className="flex items-center gap-2">
            <FileQuestion className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-base uppercase">Bank Soal Skema LSP</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={soalTipe}
              onChange={(e) => {
                const next = e.target.value as SoalType;
                setSoalTipe(next);
                setKunciJawaban(next === 'pg' ? 'A' : '');
              }}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            >
              <option value="pg">Pilihan Ganda (PG)</option>
              <option value="esai">Esai Asesmen</option>
              <option value="studi_kasus">Studi Kasus</option>
            </select>
            <input
              type="number"
              min={1}
              max={100}
              value={bobotPoin}
              onChange={(e) => setBobotPoin(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
          </div>
          <textarea
            required
            rows={2}
            value={pertanyaan}
            onChange={(e) => setPertanyaan(e.target.value)}
            placeholder="Pertanyaan uji kompetensi..."
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
          {soalTipe === 'pg' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={opsiA}
                onChange={(e) => setOpsiA(e.target.value)}
                placeholder="Opsi A"
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
              <input
                type="text"
                required
                value={opsiB}
                onChange={(e) => setOpsiB(e.target.value)}
                placeholder="Opsi B"
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
              <input
                type="text"
                required
                value={opsiC}
                onChange={(e) => setOpsiC(e.target.value)}
                placeholder="Opsi C"
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
              <input
                type="text"
                required
                value={opsiD}
                onChange={(e) => setOpsiD(e.target.value)}
                placeholder="Opsi D"
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
            </div>
          )}
          {soalTipe === 'pg' ? (
            <select
              value={kunciJawaban}
              onChange={(e) => setKunciJawaban(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            >
              <option value="A">Kunci: A</option>
              <option value="B">Kunci: B</option>
              <option value="C">Kunci: C</option>
              <option value="D">Kunci: D</option>
            </select>
          ) : (
            <input
              type="text"
              required
              value={kunciJawaban}
              onChange={(e) => setKunciJawaban(e.target.value)}
              placeholder="Pedoman penilaian asesor..."
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> Simpan Soal
          </button>
        </form>

        <form
          onSubmit={handleCreateExam}
          className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs"
        >
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-base uppercase">
              Jadwalkan Ujian Sertifikasi / Tryout
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={examJenis}
              onChange={(e) => setExamJenis(e.target.value as ExamType)}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            >
              <option value="sertifikasi">Sertifikasi LSP</option>
              <option value="tryout">Tryout Pelatihan</option>
            </select>
            <input
              type="text"
              required
              value={examJudul}
              onChange={(e) => setExamJudul(e.target.value)}
              placeholder="Judul ujian skema..."
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="datetime-local"
              required
              value={windowStart}
              onChange={(e) => setWindowStart(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
            <input
              type="datetime-local"
              required
              value={windowEnd}
              onChange={(e) => setWindowEnd(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min={5}
              max={360}
              value={durasiMenit}
              onChange={(e) => setDurasiMenit(Number(e.target.value))}
              placeholder="Durasi"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
            <input
              type="number"
              min={1}
              max={200}
              value={jumlahSoal}
              onChange={(e) => setJumlahSoal(Number(e.target.value))}
              placeholder="Jml Soal"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={passingGrade}
              onChange={(e) => setPassingGrade(Number(e.target.value))}
              placeholder="Passing"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono font-bold uppercase cursor-pointer"
          >
            Publikasikan Ujian Skema
          </button>
          {exams.length > 0 && (
            <div className="pt-2 border-t border-zinc-200 space-y-1.5">
              {exams.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#F7F5F0]"
                >
                  <span className="font-mono text-[11px] text-zinc-700">
                    [{ex.jenis.toUpperCase()}] {ex.judul} ({ex.durasiMenit} mnt)
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleLoadAttempts(ex.id)}
                    className="px-2.5 py-1 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase cursor-pointer hover:border-[#DC171F]"
                  >
                    Lihat Attempt
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Daftar Bank Soal Skema */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileQuestion className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-base uppercase">
              Bank Soal Terdaftar ({bankSoals.length} soal)
            </h2>
          </div>
          {bankSoals.length < jumlahSoal && (
            <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
              Minimal {jumlahSoal} soal dibutuhkan untuk ujian baru
            </span>
          )}
        </div>
        {bankSoals.length === 0 ? (
          <p className="text-zinc-500">Belum ada soal pada skema ini.</p>
        ) : (
          <div className="space-y-2">
            {bankSoals.map((soal, idx) => (
              <div
                key={soal.id}
                className="p-3 rounded-xl bg-[#F7F5F0] flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                    #{idx + 1} • {soal.tipe} • Bobot {soal.bobotPoin}
                  </div>
                  <div className="text-zinc-800 font-medium">{soal.pertanyaan}</div>
                  <div className="font-mono text-[10px] text-zinc-500">
                    Kunci/Pedoman: {soal.kunciJawaban}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteSoal(soal.id)}
                  className="p-1.5 rounded-full bg-white border border-zinc-300 text-red-600 hover:border-red-600 cursor-pointer shrink-0"
                  title="Hapus soal"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attempt Peserta Ujian */}
      {selectedExamId && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-base uppercase">
              Attempt Peserta Ujian ({examAttempts.length})
            </h2>
          </div>
          {examAttempts.length === 0 ? (
            <p className="text-zinc-500">Belum ada peserta yang mengerjakan ujian ini.</p>
          ) : (
            <div className="space-y-2">
              {examAttempts.map((att) => (
                <div
                  key={att.id}
                  className="p-3 rounded-xl bg-[#F7F5F0] flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <strong>{att.user.namaLengkap}</strong>{' '}
                    <span className="font-mono text-[10px] text-zinc-500">
                      (Attempt #{att.attemptNo} • {att.status})
                    </span>
                    <div className="font-mono text-[10px] text-zinc-600">
                      Skor: {att.skorAkhir ?? '-'} •{' '}
                      {att.isPassed === true
                        ? 'LULUS / KOMPETEN'
                        : att.isPassed === false
                          ? 'BELUM KOMPETEN'
                          : 'MENUNGGU REVIEW'}
                    </div>
                  </div>
                  {att.isPassed === true && (
                    <button
                      type="button"
                      onClick={() => void handleIssueCert(att.id)}
                      className="px-3 py-1.5 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Terbitkan Sertifikat
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Monitoring Peserta Skema */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#18181B]" />
            <h2 className="font-display font-bold text-base uppercase">
              Monitoring Peserta Terdaftar ({enrollments.length})
            </h2>
          </div>
        </div>
        {enrollments.length === 0 ? (
          <p className="text-zinc-500">Belum ada peserta terdaftar pada skema ini.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {enrollments.map((enr) => (
              <div
                key={enr.id}
                className="p-3 rounded-xl bg-[#F7F5F0] flex items-center justify-between gap-2"
              >
                <div>
                  <strong>{enr.user.namaLengkap}</strong>
                  <div className="font-mono text-[10px] text-zinc-500">
                    {enr.user.mahasiswaProfile?.nim ?? enr.user.email}
                  </div>
                </div>
                <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-zinc-300">
                  {enr.status}
                  {enr.trainingAttendance ? ` • ${enr.trainingAttendance.status}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
