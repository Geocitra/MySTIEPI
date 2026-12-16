import { CreateKelasKuliahSchema, CreateMataKuliahSchema } from '@mystiepi/shared';
import { useState, type FormEvent } from 'react';
import { adminApi, type MataKuliahItem, type TahunAkademikItem } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import { AdminKelasManageSection } from './AdminKelasManageSection';
import { AdminMasterStepperBar, type MasterStepKey } from './AdminMasterStepperBar';
import { AdminProdiFormCard } from './AdminProdiFormCard';
import { AdminSiadakImportCard } from './AdminSiadakImportCard';
import { AdminTahunAkademikCard } from './AdminTahunAkademikCard';

interface AdminMasterAkademikTabProps {
  prodis: ProdiItem[];
  tahuns: TahunAkademikItem[];
  mks: MataKuliahItem[];
  dosenProfiles: Array<{ id: string; nama: string; nidn: string }>;
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminMasterAkademikTab({
  prodis,
  tahuns,
  mks,
  dosenProfiles,
  onRefresh,
  onError,
  onNotice,
}: AdminMasterAkademikTabProps) {
  const [activeStep, setActiveStep] = useState<MasterStepKey>('all');

  const [mkProdiId, setMkProdiId] = useState('');
  const [kodeMk, setKodeMk] = useState('');
  const [namaMk, setNamaMk] = useState('');
  const [sksMk, setSksMk] = useState(3);
  const [semesterPaketMk, setSemesterPaketMk] = useState(1);

  const [kelasMkId, setKelasMkId] = useState('');
  const [kelasTaId, setKelasTaId] = useState('');
  const [kelasDosenId, setKelasDosenId] = useState('');
  const [namaKelas, setNamaKelas] = useState('A');
  const [kuotaKelas, setKuotaKelas] = useState(40);
  const [kelasMetode, setKelasMetode] = useState('Tuweb / Tuton');
  const [kelasHari, setKelasHari] = useState('');
  const [kelasJamMulai, setKelasJamMulai] = useState('');
  const [kelasJamSelesai, setKelasJamSelesai] = useState('');
  const [kelasLokasi, setKelasLokasi] = useState('LMS MySTIEPI (Online)');
  const [kelasTanggalMulai, setKelasTanggalMulai] = useState('');

  const hasActiveTa = tahuns.some((t) => t.isActive);
  const showStep = (step: Exclude<MasterStepKey, 'all'>) =>
    activeStep === 'all' || activeStep === step;

  const handleCreateMk = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateMataKuliahSchema, {
      prodi_id: mkProdiId,
      kode_mk: kodeMk,
      nama_mk: namaMk,
      sks: sksMk,
      semester_paket: semesterPaketMk,
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.createMataKuliah(parsed.data);
      onNotice('Mata kuliah berhasil ditambahkan.');
      setKodeMk('');
      setNamaMk('');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat mata kuliah');
    }
  };

  const handleCreateKelas = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateKelasKuliahSchema, {
      mata_kuliah_id: kelasMkId,
      tahun_akademik_id: kelasTaId,
      dosen_id: kelasDosenId,
      nama_kelas: namaKelas,
      kuota: kuotaKelas,
      bobot_presensi: 15,
      bobot_tugas: 25,
      bobot_uts: 30,
      bobot_uas: 30,
      metode_pembelajaran: kelasMetode.trim() || undefined,
      hari: kelasHari.trim() || undefined,
      jam_mulai: kelasJamMulai.trim() || undefined,
      jam_selesai: kelasJamSelesai.trim() || undefined,
      lokasi: kelasLokasi.trim() || undefined,
      tanggal_mulai: kelasTanggalMulai.trim() || undefined,
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.createKelas(parsed.data);
      onNotice('Kelas kuliah berhasil dibuka.');
      setKelasHari('');
      setKelasJamMulai('');
      setKelasJamSelesai('');
      setKelasTanggalMulai('');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuka kelas kuliah');
    }
  };

  return (
    <div className="space-y-6">
      <AdminMasterStepperBar
        activeStep={activeStep}
        onSelectStep={setActiveStep}
        prodiCount={prodis.length}
        hasActiveTa={hasActiveTa}
        taCount={tahuns.length}
        mkCount={mks.length}
        dosenCount={dosenProfiles.length}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {showStep('prodi') && (
          <AdminProdiFormCard
            prodis={prodis}
            onRefresh={onRefresh}
            onError={onError}
            onNotice={onNotice}
          />
        )}

        {showStep('ta') && (
          <AdminTahunAkademikCard
            tahuns={tahuns}
            onRefresh={onRefresh}
            onError={onError}
            onNotice={onNotice}
          />
        )}

        {showStep('mk') && (
          <form
            onSubmit={handleCreateMk}
            className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <div>
              <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                LANGKAH 3 // KURIKULUM MATA KULIAH
              </div>
              <h2 className="font-display font-bold text-base uppercase">Tambah Mata Kuliah</h2>
            </div>

            <label className="block space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Program Studi</span>
              <select
                required
                value={mkProdiId}
                onChange={(e) => setMkProdiId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="">-- Pilih Prodi --</option>
                {prodis.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.jenjang} {p.namaProdi}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Kode MK</span>
                <input
                  type="text"
                  required
                  placeholder="Cth. MNJ101"
                  value={kodeMk}
                  onChange={(e) => setKodeMk(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="col-span-2 space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Nama Mata Kuliah</span>
                <input
                  type="text"
                  required
                  placeholder="Cth. Pengantar Manajemen"
                  value={namaMk}
                  onChange={(e) => setNamaMk(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <label className="space-y-1 text-[11px]">
                <span className="block font-mono font-bold uppercase text-zinc-500">SKS</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={sksMk}
                  onChange={(e) => setSksMk(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="block font-mono font-bold uppercase text-zinc-500">
                  Semester Paket
                </span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={semesterPaketMk}
                  onChange={(e) => setSemesterPaketMk(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <button
                type="submit"
                className="ml-auto px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
              >
                Simpan MK
              </button>
            </div>

            {mks.length > 0 && (
              <div className="pt-3 border-t border-zinc-200 space-y-1.5 max-h-40 overflow-y-auto">
                <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                  Mata Kuliah Terdaftar ({mks.length})
                </div>
                {mks.map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-xs gap-2">
                    <span className="truncate">
                      <strong>{m.kodeMk}</strong> — {m.namaMk}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500 shrink-0">
                      {m.sks} SKS
                    </span>
                  </div>
                ))}
              </div>
            )}
          </form>
        )}

        {showStep('kelas') && (
          <form
            onSubmit={handleCreateKelas}
            className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <div>
              <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                LANGKAH 4 // PENJADWALAN KELAS
              </div>
              <h2 className="font-display font-bold text-base uppercase">Buka Kelas Kuliah</h2>
            </div>

            <label className="block space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Mata Kuliah</span>
              <select
                required
                value={kelasMkId}
                onChange={(e) => setKelasMkId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="">-- Pilih Mata Kuliah --</option>
                {mks.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.kodeMk} — {m.namaMk}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Tahun Akademik</span>
                <select
                  required
                  value={kelasTaId}
                  onChange={(e) => setKelasTaId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                >
                  <option value="">-- Tahun Akademik --</option>
                  {tahuns.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Dosen Pengampu</span>
                <select
                  required
                  value={kelasDosenId}
                  onChange={(e) => setKelasDosenId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                >
                  <option value="">-- Dosen Pengampu --</option>
                  {dosenProfiles.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nama} ({d.nidn})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Nama Kelas</span>
                <input
                  type="text"
                  required
                  placeholder="Cth. A"
                  value={namaKelas}
                  onChange={(e) => setNamaKelas(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Kuota Kursi</span>
                <input
                  type="number"
                  min={5}
                  max={200}
                  required
                  value={kuotaKelas}
                  onChange={(e) => setKuotaKelas(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Metode Kelas</span>
                <input
                  type="text"
                  placeholder="Tuweb / Tuton / TTM"
                  value={kelasMetode}
                  onChange={(e) => setKelasMetode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Hari Kuliah</span>
                <input
                  type="text"
                  placeholder="Cth. Senin"
                  value={kelasHari}
                  onChange={(e) => setKelasHari(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Jam Mulai</span>
                <input
                  type="text"
                  placeholder="08:00"
                  value={kelasJamMulai}
                  onChange={(e) => setKelasJamMulai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Jam Selesai</span>
                <input
                  type="text"
                  placeholder="10:30"
                  value={kelasJamSelesai}
                  onChange={(e) => setKelasJamSelesai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">Lokasi / Ruang</span>
                <input
                  type="text"
                  placeholder="LMS MySTIEPI / Ruang"
                  value={kelasLokasi}
                  onChange={(e) => setKelasLokasi(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="font-mono font-bold uppercase text-zinc-500">
                  Tanggal Mulai Kuliah
                </span>
                <input
                  type="date"
                  value={kelasTanggalMulai}
                  onChange={(e) => setKelasTanggalMulai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
                />
              </label>
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Buka Kelas
            </button>
          </form>
        )}

        {showStep('kelas') && (
          <>
            <AdminSiadakImportCard onRefresh={onRefresh} onError={onError} onNotice={onNotice} />
            <AdminKelasManageSection
              prodis={prodis}
              dosenProfiles={dosenProfiles}
              onError={onError}
              onNotice={onNotice}
            />
          </>
        )}
      </div>
    </div>
  );
}
