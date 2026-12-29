import { CreateMataKuliahSchema } from '@mystiepi/shared';
import { Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { adminApi, type MataKuliahItem } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import { AdminModal } from './AdminModal';
import { AdminPaginationBar } from './AdminPaginationBar';
import { AdminProdiFormCard } from './AdminProdiFormCard';
import { InfoTooltip } from '../ui/InfoTooltip';

interface AdminProdiMkSectionProps {
  prodis: ProdiItem[];
  mks: MataKuliahItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminProdiMkSection({
  prodis,
  mks,
  onRefresh,
  onError,
  onNotice,
}: AdminProdiMkSectionProps) {
  const [prodiFilter, setProdiFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [prodiModalOpen, setProdiModalOpen] = useState(false);
  const [mkModalOpen, setMkModalOpen] = useState(false);

  const [mkProdiId, setMkProdiId] = useState('');
  const [kodeMk, setKodeMk] = useState('');
  const [namaMk, setNamaMk] = useState('');
  const [sksMk, setSksMk] = useState(3);
  const [semesterPaketMk, setSemesterPaketMk] = useState(1);
  const [kodeMkBreakdown, setKodeMkBreakdown] = useState('');

  useEffect(() => {
    if (!mkModalOpen || !mkProdiId) {
      setKodeMkBreakdown('');
      return;
    }
    let active = true;
    adminApi
      .previewAcademicCode({ type: 'mk', prodi_id: mkProdiId, semester_paket: semesterPaketMk })
      .then((res) => {
        if (!active) return;
        setKodeMk(res.data.code);
        setKodeMkBreakdown(res.data.breakdown);
      })
      .catch(() => {
        if (active) setKodeMkBreakdown('');
      });
    return () => {
      active = false;
    };
  }, [mkModalOpen, mkProdiId, semesterPaketMk]);

  const filteredMks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mks.filter((m) => {
      if (prodiFilter && m.prodi?.id !== prodiFilter) return false;
      if (semesterFilter && String(m.semesterPaket) !== semesterFilter) return false;
      if (!q) return true;
      return m.kodeMk.toLowerCase().includes(q) || m.namaMk.toLowerCase().includes(q);
    });
  }, [mks, prodiFilter, semesterFilter, search]);

  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(filteredMks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedMks = filteredMks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
      setMkModalOpen(false);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat mata kuliah');
    }
  };

  return (
    <div className="space-y-4">
      {/* Action Toolbar */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kode atau nama MK..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>
          <select
            value={semesterFilter}
            onChange={(e) => {
              setSemesterFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter semester paket"
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="">Semua Semester</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={String(s)}>
                Semester {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-tour="admin-prodi-form"
            onClick={() => setProdiModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-300 bg-white text-[#18181B] font-mono text-xs font-bold uppercase hover:bg-zinc-100 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Kelola Prodi ({prodis.length})
          </button>
          <button
            type="button"
            data-tour="admin-mk-form"
            onClick={() => setMkModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Mata Kuliah
          </button>
          <InfoTooltip
            title="Kode Otomatis (AUTO)"
            description="Saat membuat Prodi, MK, atau Akun Sivitas, Anda bisa memilih Prodi/Semester agar kode terbentuk otomatis atau mengetik kode manual."
          />
        </div>
      </div>

      {/* Prodi Quick Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setProdiFilter('')}
          className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
            prodiFilter === ''
              ? 'bg-[#18181B] text-white'
              : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          Semua Prodi ({mks.length})
        </button>
        {prodis.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setProdiFilter(p.id)}
            className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
              prodiFilter === p.id
                ? 'bg-[#18181B] text-white'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            {p.kodeProdi} • {p.jenjang} {p.namaProdi}
          </button>
        ))}
      </div>

      {/* Data Table: Mata Kuliah */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
          Daftar Mata Kuliah Kurikulum ({filteredMks.length})
        </div>
        {filteredMks.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">
            Belum ada mata kuliah yang cocok dengan filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[10px] uppercase text-zinc-500">
                  <th className="py-2 pr-3">Kode MK</th>
                  <th className="py-2 pr-3">Nama Mata Kuliah</th>
                  <th className="py-2 pr-3">Program Studi</th>
                  <th className="py-2 pr-3">SKS</th>
                  <th className="py-2">Semester</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {pagedMks.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-[#DC171F]">{m.kodeMk}</td>
                    <td className="py-2.5 pr-3 font-semibold text-[#18181B]">{m.namaMk}</td>
                    <td className="py-2.5 pr-3 text-zinc-600">
                      {m.prodi ? `${m.prodi.kodeProdi} — ${m.prodi.namaProdi}` : '-'}
                    </td>
                    <td className="py-2.5 pr-3 font-mono">{m.sks} SKS</td>
                    <td className="py-2.5 font-mono">Sem {m.semesterPaket}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPaginationBar
          page={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filteredMks.length}
          onPageChange={setPage}
        />
      </div>

      <AdminModal
        open={prodiModalOpen}
        title="Kelola Program Studi"
        subtitle="1. Persiapan Semester"
        onClose={() => setProdiModalOpen(false)}
      >
        <AdminProdiFormCard
          prodis={prodis}
          onRefresh={onRefresh}
          onError={onError}
          onNotice={onNotice}
        />
      </AdminModal>

      <AdminModal
        open={mkModalOpen}
        title="Tambah Mata Kuliah Baru"
        subtitle="1. Persiapan Semester"
        onClose={() => setMkModalOpen(false)}
      >
        <form onSubmit={handleCreateMk} className="space-y-3 text-xs">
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
              {kodeMkBreakdown && (
                <p className="text-[10px] font-mono text-zinc-500">{kodeMkBreakdown}</p>
              )}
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
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">SKS</span>
              <input
                type="number"
                min={1}
                max={6}
                value={sksMk}
                onChange={(e) => setSksMk(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Semester Paket</span>
              <input
                type="number"
                min={1}
                max={8}
                value={semesterPaketMk}
                onChange={(e) => setSemesterPaketMk(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMkModalOpen(false)}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#DC171F] text-white text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Simpan MK
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
