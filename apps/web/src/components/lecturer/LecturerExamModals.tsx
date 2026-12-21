import {
  CreateBankSoalSchema,
  CreateExamSchema,
  type ExamType,
  type SoalType,
} from '@mystiepi/shared';
import { PlusCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { lecturerApi } from '../../lib/lecturerApi';
import { validateWithSchema } from '../../lib/validation';
import { PortalModal } from '../ui/PortalModal';

interface LecturerCreateSoalModalProps {
  open: boolean;
  mataKuliahId: string;
  onClose: () => void;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
  onCreated: () => Promise<void>;
}

export function LecturerCreateSoalModal({
  open,
  mataKuliahId,
  onClose,
  onError,
  onNotice,
  onCreated,
}: LecturerCreateSoalModalProps) {
  const [soalTipe, setSoalTipe] = useState<SoalType>('pg');
  const [pertanyaan, setPertanyaan] = useState('');
  const [opsiA, setOpsiA] = useState('');
  const [opsiB, setOpsiB] = useState('');
  const [opsiC, setOpsiC] = useState('');
  const [opsiD, setOpsiD] = useState('');
  const [kunciJawaban, setKunciJawaban] = useState('A');
  const [bobotPoin, setBobotPoin] = useState(10);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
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
    setSaving(true);
    try {
      await lecturerApi.createBankSoal(parsed.data);
      onNotice('Soal berhasil ditambahkan ke Bank Soal mata kuliah.');
      setPertanyaan('');
      setOpsiA('');
      setOpsiB('');
      setOpsiC('');
      setOpsiD('');
      onClose();
      await onCreated();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menambah soal');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalModal
      open={open}
      onClose={onClose}
      title="Tambah Soal ke Bank Soal MK"
      subtitle="Bank Soal Mata Kuliah"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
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
            <option value="pg">Pilihan Ganda</option>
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

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            <PlusCircle className="w-3.5 h-3.5" /> {saving ? 'Menyimpan...' : 'Simpan ke Bank Soal'}
          </button>
        </div>
      </form>
    </PortalModal>
  );
}

interface LecturerCreateExamModalProps {
  open: boolean;
  kelasId: string;
  defaultSesiId?: string;
  defaultJenis?: ExamType;
  onClose: () => void;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
  onCreated: (examId: string) => Promise<void>;
}

export function LecturerCreateExamModal({
  open,
  kelasId,
  defaultSesiId,
  defaultJenis = 'quiz',
  onClose,
  onError,
  onNotice,
  onCreated,
}: LecturerCreateExamModalProps) {
  const [examJenis, setExamJenis] = useState<ExamType>(defaultJenis);
  const [examJudul, setExamJudul] = useState('');
  const [windowStart, setWindowStart] = useState('');
  const [windowEnd, setWindowEnd] = useState('');
  const [durasiMenit, setDurasiMenit] = useState(60);
  const [jumlahSoal, setJumlahSoal] = useState(5);
  const [passingGrade, setPassingGrade] = useState(70);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateExamSchema, {
      kelas_id: kelasId,
      ...(defaultSesiId ? { sesi_id: defaultSesiId } : {}),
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
    setSaving(true);
    try {
      const res = await lecturerApi.createExam(parsed.data);
      onNotice('Jadwal ujian kelas berhasil dibuat.');
      setExamJudul('');
      onClose();
      await onCreated(res.data.id);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menjadwalkan ujian');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalModal
      open={open}
      onClose={onClose}
      title="Jadwalkan Ujian Kelas (Quiz / UTS / UAS)"
      subtitle="Evaluasi Kelas"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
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

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Publikasikan Ujian'}
          </button>
        </div>
      </form>
    </PortalModal>
  );
}
