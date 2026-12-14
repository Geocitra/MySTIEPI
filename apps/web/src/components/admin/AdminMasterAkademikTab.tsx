import {
  CreateKelasKuliahSchema,
  CreateMataKuliahSchema,
  CreateTahunAkademikSchema,
} from '@mystiepi/shared';
import { useState, type FormEvent } from 'react';
import { adminApi, type MataKuliahItem, type TahunAkademikItem } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import { AdminKelasManageSection } from './AdminKelasManageSection';
import { AdminProdiFormCard } from './AdminProdiFormCard';
import { AdminSiadakImportCard } from './AdminSiadakImportCard';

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
  const [kodeTa, setKodeTa] = useState('');
  const [namaTa, setNamaTa] = useState('');
  const [krsStart, setKrsStart] = useState('');
  const [krsEnd, setKrsEnd] = useState('');

  const [mkProdiId, setMkProdiId] = useState('');
  const [kodeMk, setKodeMk] = useState('');
  const [namaMk, setNamaMk] = useState('');
  const [sksMk, setSksMk] = useState(3);

  const [kelasMkId, setKelasMkId] = useState('');
  const [kelasTaId, setKelasTaId] = useState('');
  const [kelasDosenId, setKelasDosenId] = useState('');
  const [namaKelas, setNamaKelas] = useState('A');
  const [kelasMetode, setKelasMetode] = useState('Tuweb / Tuton');
  const [kelasHari, setKelasHari] = useState('');
  const [kelasJamMulai, setKelasJamMulai] = useState('');
  const [kelasJamSelesai, setKelasJamSelesai] = useState('');
  const [kelasLokasi, setKelasLokasi] = useState('LMS MySTIEPI (Online)');
  const [kelasTanggalMulai, setKelasTanggalMulai] = useState('');

  const handleCreateTa = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateTahunAkademikSchema, {
      kode: kodeTa,
      nama: namaTa,
      is_active: true,
      krs_start_at: krsStart,
      krs_end_at: krsEnd,
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.createTahunAkademik(parsed.data);
      onNotice('Tahun akademik berhasil ditambahkan.');
      setKodeTa('');
      setNamaTa('');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat tahun akademik');
    }
  };

  const handleActivateTa = async (taId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.activateTahunAkademik(taId);
      onNotice('Tahun Akademik aktif berhasil diperbarui.');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengaktifkan tahun akademik');
    }
  };

  const handleCreateMk = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateMataKuliahSchema, {
      prodi_id: mkProdiId,
      kode_mk: kodeMk,
      nama_mk: namaMk,
      sks: sksMk,
      semester_paket: 1,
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
      kuota: 40,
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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <AdminProdiFormCard onRefresh={onRefresh} onError={onError} onNotice={onNotice} />

      <form
        onSubmit={handleCreateTa}
        className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <h2 className="font-display font-bold text-base uppercase">Tambah Tahun Akademik</h2>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            required
            placeholder="Kode 5 digit (20261)"
            value={kodeTa}
            onChange={(e) => setKodeTa(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Nama (Ganjil 2026/2027)"
            value={namaTa}
            onChange={(e) => setNamaTa(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="datetime-local"
            required
            value={krsStart}
            onChange={(e) => setKrsStart(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <input
            type="datetime-local"
            required
            value={krsEnd}
            onChange={(e) => setKrsEnd(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
        >
          Simpan Tahun Akademik
        </button>
        {tahuns.length > 0 && (
          <div className="pt-3 border-t border-zinc-200 space-y-1.5">
            {tahuns.map((ta) => (
              <div key={ta.id} className="flex items-center justify-between text-xs">
                <span>
                  <strong>{ta.kode}</strong> — {ta.nama}
                </span>
                {ta.isActive ? (
                  <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Aktif
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleActivateTa(ta.id)}
                    className="font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-[#F7F5F0] hover:bg-zinc-200 cursor-pointer"
                  >
                    Aktifkan
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </form>

      <form
        onSubmit={handleCreateMk}
        className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <h2 className="font-display font-bold text-base uppercase">Tambah Mata Kuliah</h2>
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
        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            required
            placeholder="Kode MK"
            value={kodeMk}
            onChange={(e) => setKodeMk(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Nama Mata Kuliah"
            value={namaMk}
            onChange={(e) => setNamaMk(e.target.value)}
            className="col-span-2 px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </div>
        <input
          type="number"
          min={1}
          max={6}
          value={sksMk}
          onChange={(e) => setSksMk(Number(e.target.value))}
          className="w-24 px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <button
          type="submit"
          className="ml-2 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
        >
          Simpan MK
        </button>
      </form>

      <form
        onSubmit={handleCreateKelas}
        className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <h2 className="font-display font-bold text-base uppercase">Buka Kelas Kuliah</h2>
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
        <div className="grid grid-cols-2 gap-2">
          <select
            required
            value={kelasTaId}
            onChange={(e) => setKelasTaId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="">-- Tahun Akademik --</option>
            {tahuns.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nama}
              </option>
            ))}
          </select>
          <select
            required
            value={kelasDosenId}
            onChange={(e) => setKelasDosenId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="">-- Dosen Pengampu --</option>
            {dosenProfiles.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nama} ({d.nidn})
              </option>
            ))}
          </select>
        </div>
        <input
          type="text"
          required
          placeholder="Nama Kelas (cth. A)"
          value={namaKelas}
          onChange={(e) => setNamaKelas(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Metode (Tuweb / Tuton / TTM)"
            value={kelasMetode}
            onChange={(e) => setKelasMetode(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <input
            type="text"
            placeholder="Hari (cth. Senin)"
            value={kelasHari}
            onChange={(e) => setKelasHari(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <input
            type="text"
            placeholder="Jam Mulai (08:00)"
            value={kelasJamMulai}
            onChange={(e) => setKelasJamMulai(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <input
            type="text"
            placeholder="Jam Selesai (10:30)"
            value={kelasJamSelesai}
            onChange={(e) => setKelasJamSelesai(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <input
            type="text"
            placeholder="Lokasi / Ruang"
            value={kelasLokasi}
            onChange={(e) => setKelasLokasi(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <input
            type="date"
            value={kelasTanggalMulai}
            onChange={(e) => setKelasTanggalMulai(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer"
        >
          Buka Kelas
        </button>
      </form>

      <AdminSiadakImportCard onRefresh={onRefresh} onError={onError} onNotice={onNotice} />

      <AdminKelasManageSection
        prodis={prodis}
        dosenProfiles={dosenProfiles}
        onError={onError}
        onNotice={onNotice}
      />
    </div>
  );
}
