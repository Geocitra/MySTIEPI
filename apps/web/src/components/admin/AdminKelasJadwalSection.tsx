import { CreateKelasKuliahSchema } from '@mystiepi/shared';
import { FileSpreadsheet, Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { adminApi, type MataKuliahItem, type TahunAkademikItem } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import { AdminKelasManageSection } from './AdminKelasManageSection';
import { AdminModal } from './AdminModal';
import { AdminSiadakImportCard } from './AdminSiadakImportCard';

interface AdminKelasJadwalSectionProps {
  prodis: ProdiItem[];
  tahuns: TahunAkademikItem[];
  mks: MataKuliahItem[];
  dosenProfiles: Array<{ id: string; nama: string; nidn: string }>;
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminKelasJadwalSection({
  prodis,
  tahuns,
  mks,
  dosenProfiles,
  onRefresh,
  onError,
  onNotice,
}: AdminKelasJadwalSectionProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [siadakOpen, setSiadakOpen] = useState(false);

  const [kelasMkId, setKelasMkId] = useState('');
  const [kelasTaId, setKelasTaId] = useState('');
  const [kelasDosenId, setKelasDosenId] = useState('');
  const [namaKelas, setNamaKelas] = useState('A');
  const [kelasCodeBreakdown, setKelasCodeBreakdown] = useState('');
  const [kuotaKelas, setKuotaKelas] = useState(40);
  const [kelasMetode, setKelasMetode] = useState('Tuweb / Tuton');
  const [kelasHari, setKelasHari] = useState('');
  const [kelasJamMulai, setKelasJamMulai] = useState('');
  const [kelasJamSelesai, setKelasJamSelesai] = useState('');
  const [kelasLokasi, setKelasLokasi] = useState('LMS MySTIEPI (Online)');
  const [kelasTanggalMulai, setKelasTanggalMulai] = useState('');

  useEffect(() => {
    if (!createOpen || !kelasMkId || !kelasTaId) return;
    let active = true;
    void adminApi
      .previewAcademicCode({
        type: 'kelas',
        mata_kuliah_id: kelasMkId,
        tahun_akademik_id: kelasTaId,
      })
      .then((res) => {
        if (!active) return;
        setNamaKelas(res.data.code);
        setKelasCodeBreakdown(res.data.breakdown);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [createOpen, kelasMkId, kelasTaId]);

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
      setCreateOpen(false);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuka kelas kuliah');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-zinc-600">
          Kelola kelas kuliah aktif, jadwal pertemuan, kuota kursi, roster mahasiswa, dan impor KRS.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSiadakOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-300 bg-white text-[#18181B] font-mono text-xs font-bold uppercase hover:bg-zinc-100 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Import KRS SIADAK
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Buka Kelas Baru
          </button>
        </div>
      </div>

      <AdminKelasManageSection
        prodis={prodis}
        dosenProfiles={dosenProfiles}
        onError={onError}
        onNotice={onNotice}
      />

      <AdminModal
        open={createOpen}
        title="Buka Kelas Kuliah Baru"
        subtitle="1. Persiapan Semester"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateKelas} className="space-y-3 text-xs">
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
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Nama Kelas</span>
              <input
                type="text"
                required
                value={namaKelas}
                onChange={(e) => setNamaKelas(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-mono"
              />
              {kelasCodeBreakdown && (
                <span className="block text-[10px] font-mono text-zinc-500">
                  {kelasCodeBreakdown}
                </span>
              )}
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
                value={kelasLokasi}
                onChange={(e) => setKelasLokasi(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Tanggal Mulai</span>
              <input
                type="date"
                value={kelasTanggalMulai}
                onChange={(e) => setKelasTanggalMulai(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#DC171F] text-white text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Buka Kelas
            </button>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={siadakOpen}
        title="Import KRS SIADAK (Batch)"
        subtitle="1. Persiapan Semester"
        onClose={() => setSiadakOpen(false)}
      >
        <AdminSiadakImportCard
          onRefresh={async () => {
            setSiadakOpen(false);
            await onRefresh();
          }}
          onError={onError}
          onNotice={onNotice}
        />
      </AdminModal>
    </div>
  );
}
