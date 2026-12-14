import {
  CreateBankSoalSchema,
  CreateExamSchema,
  CreatePmbPeriodSchema,
  type PmbJalur,
  type SoalType,
} from '@mystiepi/shared';
import { FileQuestion, Timer } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  adminApi,
  type AdminBankSoalItem,
  type TahunAkademikItem,
} from '../../lib/adminApi';
import type { PmbPeriodItem } from '../../lib/api';
import type { ExamItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { AdminPmbCbtExamsList } from './AdminPmbCbtExamsList';
import { AdminPmbPeriodForm } from './AdminPmbPeriodForm';

interface AdminPmbCbtSectionProps {
  tahuns: TahunAkademikItem[];
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminPmbCbtSection({ tahuns, onError, onNotice }: AdminPmbCbtSectionProps) {
  const [periods, setPeriods] = useState<PmbPeriodItem[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [bankSoals, setBankSoals] = useState<AdminBankSoalItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);

  // Form Gelombang PMB
  const [taId, setTaId] = useState('');
  const [namaGelombang, setNamaGelombang] = useState('');
  const [jalur, setJalur] = useState<PmbJalur>('reguler');
  const [biayaPendaftaran, setBiayaPendaftaran] = useState(250000);
  const [biayaDaftarUlang, setBiayaDaftarUlang] = useState(1500000);
  const [requiresCbt, setRequiresCbt] = useState(true);
  const [openAt, setOpenAt] = useState('');
  const [closeAt, setCloseAt] = useState('');

  // Form Bank Soal PMB
  const [soalTipe, setSoalTipe] = useState<SoalType>('pg');
  const [pertanyaan, setPertanyaan] = useState('');
  const [opsiA, setOpsiA] = useState('');
  const [opsiB, setOpsiB] = useState('');
  const [opsiC, setOpsiC] = useState('');
  const [opsiD, setOpsiD] = useState('');
  const [kunciJawaban, setKunciJawaban] = useState('A');
  const [bobotPoin, setBobotPoin] = useState(10);

  // Form Exam CBT PMB
  const [examJudul, setExamJudul] = useState('');
  const [windowStart, setWindowStart] = useState('');
  const [windowEnd, setWindowEnd] = useState('');
  const [durasiMenit, setDurasiMenit] = useState(60);
  const [jumlahSoal, setJumlahSoal] = useState(5);
  const [passingGrade, setPassingGrade] = useState(65);

  useEffect(() => {
    if (tahuns.length > 0 && !taId) {
      const active = tahuns.find((t) => t.isActive) ?? tahuns[0];
      setTaId(active.id);
    }
  }, [tahuns, taId]);

  const loadPeriods = useCallback(async () => {
    try {
      const res = await adminApi.listAllPmbPeriods();
      setPeriods(res.data);
      if (res.data.length > 0 && !selectedPeriodId) {
        setSelectedPeriodId(res.data[0].id);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar gelombang PMB');
    }
  }, [selectedPeriodId, onError]);

  const loadPeriodCbt = useCallback(async () => {
    if (!selectedPeriodId) {
      setBankSoals([]);
      setExams([]);
      return;
    }
    try {
      const [sRes, eRes] = await Promise.all([
        adminApi.listBankSoalsByPmbPeriod(selectedPeriodId),
        adminApi.listExamsByPmbPeriod(selectedPeriodId),
      ]);
      setBankSoals(sRes.data);
      setExams(eRes.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat Bank Soal / Jadwal CBT PMB');
    }
  }, [selectedPeriodId, onError]);

  useEffect(() => {
    void loadPeriods();
  }, [loadPeriods]);

  useEffect(() => {
    void loadPeriodCbt();
  }, [loadPeriodCbt]);

  const handleCreatePeriod = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreatePmbPeriodSchema, {
      tahun_akademik_id: taId,
      nama_gelombang: namaGelombang,
      jalur,
      biaya_pendaftaran: biayaPendaftaran,
      biaya_daftar_ulang: biayaDaftarUlang,
      requires_cbt: requiresCbt,
      open_at: openAt ? new Date(openAt) : new Date(),
      close_at: closeAt ? new Date(closeAt) : new Date(Date.now() + 86400_000 * 30),
      is_active: true,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      const res = await adminApi.createPmbPeriod(parsed.data);
      onNotice(`Gelombang PMB "${res.data.namaGelombang}" berhasil dibuat.`);
      setNamaGelombang('');
      setSelectedPeriodId(res.data.id);
      await loadPeriods();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat gelombang PMB');
    }
  };

  const handleCreateSoal = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPeriodId) return;
    const opsiJson =
      soalTipe === 'pg'
        ? { A: opsiA.trim(), B: opsiB.trim(), C: opsiC.trim(), D: opsiD.trim() }
        : undefined;
    const parsed = validateWithSchema(CreateBankSoalSchema, {
      pmb_period_id: selectedPeriodId,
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
      onNotice('Soal seleksi PMB berhasil ditambahkan ke Bank Soal.');
      setPertanyaan('');
      setOpsiA('');
      setOpsiB('');
      setOpsiC('');
      setOpsiD('');
      await loadPeriodCbt();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menambah soal seleksi PMB');
    }
  };

  const handleDeleteSoal = async (soalId: string) => {
    onError(null);
    onNotice(null);
    try {
      const res = await adminApi.deleteBankSoal(soalId);
      onNotice(
        res.data.archived
          ? 'Soal sudah terpakai pada attempt peserta sehingga diarsipkan (soft-archive).'
          : 'Soal seleksi PMB berhasil dihapus.'
      );
      await loadPeriodCbt();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus soal PMB');
    }
  };

  const handleCreateCbtExam = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPeriodId) return;
    const parsed = validateWithSchema(CreateExamSchema, {
      pmb_period_id: selectedPeriodId,
      jenis: 'pmb_seleksi',
      judul: examJudul,
      window_start: windowStart ? new Date(windowStart) : new Date(),
      window_end: windowEnd ? new Date(windowEnd) : new Date(Date.now() + 86400_000 * 7),
      durasi_menit: durasiMenit,
      jumlah_soal: jumlahSoal,
      passing_grade: passingGrade,
      max_attempts: 1,
      is_randomized: true,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await adminApi.createExam(parsed.data);
      onNotice('Jadwal Tes Seleksi CBT PMB berhasil dibuat.');
      setExamJudul('');
      await loadPeriodCbt();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat jadwal CBT PMB');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <AdminPmbPeriodForm
          tahuns={tahuns}
          taId={taId}
          jalur={jalur}
          namaGelombang={namaGelombang}
          biayaPendaftaran={biayaPendaftaran}
          biayaDaftarUlang={biayaDaftarUlang}
          openAt={openAt}
          closeAt={closeAt}
          requiresCbt={requiresCbt}
          onTaIdChange={setTaId}
          onJalurChange={setJalur}
          onNamaGelombangChange={setNamaGelombang}
          onBiayaPendaftaranChange={setBiayaPendaftaran}
          onBiayaDaftarUlangChange={setBiayaDaftarUlang}
          onOpenAtChange={setOpenAt}
          onCloseAtChange={setCloseAt}
          onRequiresCbtChange={setRequiresCbt}
          onSubmit={handleCreatePeriod}
        />

        {/* Manajemen Bank Soal & Jadwal CBT Seleksi PMB */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-[#DC171F]" />
              <h2 className="font-display font-extrabold text-base uppercase">
                Bank Soal &amp; Jadwal CBT Seleksi PMB
              </h2>
            </div>
            <select
              value={selectedPeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              aria-label="Pilih Gelombang PMB untuk CBT"
              className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 font-medium"
            >
              {periods.length === 0 ? (
                <option value="">Belum ada gelombang PMB</option>
              ) : (
                periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.namaGelombang} ({p.jalur.toUpperCase()})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={handleCreateSoal} className="p-3.5 rounded-xl bg-[#F7F5F0] space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase text-zinc-600 flex items-center gap-1.5">
                <FileQuestion className="w-3.5 h-3.5 text-[#DC171F]" /> Tambah Soal Seleksi CBT (
                {bankSoals.length} soal aktif)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={soalTipe}
                  onChange={(e) => setSoalTipe(e.target.value as SoalType)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300"
                >
                  <option value="pg">Pilihan Ganda</option>
                  <option value="esai">Esai</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={bobotPoin}
                  onChange={(e) => setBobotPoin(Number(e.target.value))}
                  placeholder="Poin"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300"
                />
              </div>
              <textarea
                required
                rows={2}
                value={pertanyaan}
                onChange={(e) => setPertanyaan(e.target.value)}
                placeholder="Pertanyaan Tes Potensi Akademik / Bahasa / Keuangan..."
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300"
              />
              {soalTipe === 'pg' && (
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    required
                    value={opsiA}
                    onChange={(e) => setOpsiA(e.target.value)}
                    placeholder="Opsi A"
                    className="px-2 py-1 rounded-lg bg-white border border-zinc-300"
                  />
                  <input
                    required
                    value={opsiB}
                    onChange={(e) => setOpsiB(e.target.value)}
                    placeholder="Opsi B"
                    className="px-2 py-1 rounded-lg bg-white border border-zinc-300"
                  />
                  <input
                    required
                    value={opsiC}
                    onChange={(e) => setOpsiC(e.target.value)}
                    placeholder="Opsi C"
                    className="px-2 py-1 rounded-lg bg-white border border-zinc-300"
                  />
                  <input
                    required
                    value={opsiD}
                    onChange={(e) => setOpsiD(e.target.value)}
                    placeholder="Opsi D"
                    className="px-2 py-1 rounded-lg bg-white border border-zinc-300"
                  />
                </div>
              )}
              <div className="flex gap-2">
                {soalTipe === 'pg' ? (
                  <select
                    value={kunciJawaban}
                    onChange={(e) => setKunciJawaban(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300"
                  >
                    <option value="A">Kunci: A</option>
                    <option value="B">Kunci: B</option>
                    <option value="C">Kunci: C</option>
                    <option value="D">Kunci: D</option>
                  </select>
                ) : (
                  <input
                    required
                    value={kunciJawaban}
                    onChange={(e) => setKunciJawaban(e.target.value)}
                    placeholder="Rubrik kunci esai..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300"
                  />
                )}
                <button
                  type="submit"
                  disabled={!selectedPeriodId}
                  className="px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  Simpan Soal
                </button>
              </div>
            </form>

            <form onSubmit={handleCreateCbtExam} className="p-3.5 rounded-xl bg-[#F7F5F0] space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase text-zinc-600">
                Jadwalkan Sesi CBT PMB ({exams.length} sesi)
              </div>
              <input
                type="text"
                required
                value={examJudul}
                onChange={(e) => setExamJudul(e.target.value)}
                placeholder="Judul Tes CBT (mis. Tes Potensi Akademik Gel. 1)"
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="datetime-local"
                  required
                  aria-label="Waktu Buka CBT PMB"
                  value={windowStart}
                  onChange={(e) => setWindowStart(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-white border border-zinc-300"
                />
                <input
                  type="datetime-local"
                  required
                  aria-label="Waktu Tutup CBT PMB"
                  value={windowEnd}
                  onChange={(e) => setWindowEnd(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-white border border-zinc-300"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="number"
                  min={5}
                  value={durasiMenit}
                  onChange={(e) => setDurasiMenit(Number(e.target.value))}
                  placeholder="Menit"
                  className="px-2 py-1.5 rounded-lg bg-white border border-zinc-300"
                />
                <input
                  type="number"
                  min={1}
                  value={jumlahSoal}
                  onChange={(e) => setJumlahSoal(Number(e.target.value))}
                  placeholder="Jml Soal"
                  className="px-2 py-1.5 rounded-lg bg-white border border-zinc-300"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={passingGrade}
                  onChange={(e) => setPassingGrade(Number(e.target.value))}
                  placeholder="Pass"
                  className="px-2 py-1.5 rounded-lg bg-white border border-zinc-300"
                />
              </div>
              <button
                type="submit"
                disabled={!selectedPeriodId}
                className="w-full py-1.5 rounded-full bg-[#DC171F] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
              >
                Terbitkan Jadwal CBT Seleksi
              </button>
            </form>
          </div>

          <AdminPmbCbtExamsList
            bankSoals={bankSoals}
            exams={exams}
            onDeleteSoal={(id) => void handleDeleteSoal(id)}
            onError={onError}
            onNotice={onNotice}
          />
        </div>
      </div>
    </div>
  );
}
