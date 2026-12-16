import { buildTaCodeAndName, CreateTahunAkademikSchema } from '@mystiepi/shared';
import { useState, type FormEvent } from 'react';
import { adminApi, type TahunAkademikItem } from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminTahunAkademikCardProps {
  tahuns: TahunAkademikItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminTahunAkademikCard({
  tahuns,
  onRefresh,
  onError,
  onNotice,
}: AdminTahunAkademikCardProps) {
  const initialTa = buildTaCodeAndName(new Date().getFullYear(), '1');
  const [taYear, setTaYear] = useState<number>(new Date().getFullYear());
  const [taSemType, setTaSemType] = useState<'1' | '2' | '3'>('1');
  const [kodeTa, setKodeTa] = useState(initialTa.kode);
  const [namaTa, setNamaTa] = useState(initialTa.nama);
  const [taBreakdown, setTaBreakdown] = useState(initialTa.breakdown);
  const [krsStart, setKrsStart] = useState('');
  const [krsEnd, setKrsEnd] = useState('');

  const applyTaPreset = (nextYear: number, nextSem: '1' | '2' | '3') => {
    setTaYear(nextYear);
    setTaSemType(nextSem);
    const built = buildTaCodeAndName(nextYear, nextSem);
    setKodeTa(built.kode);
    setNamaTa(built.nama);
    setTaBreakdown(built.breakdown);
  };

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
      setKrsStart('');
      setKrsEnd('');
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

  return (
    <form
      onSubmit={handleCreateTa}
      className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
    >
      <div>
        <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
          LANGKAH 2 // KALENDER &amp; PERIODE KRS
        </div>
        <h2 className="font-display font-bold text-base uppercase">Tambah Tahun Akademik</h2>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[11px]">
          <span className="font-mono font-bold uppercase text-zinc-500">Tahun Mulai</span>
          <input
            type="number"
            min={2020}
            max={2099}
            value={taYear}
            onChange={(e) => applyTaPreset(Number(e.target.value), taSemType)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </label>
        <label className="space-y-1 text-[11px]">
          <span className="font-mono font-bold uppercase text-zinc-500">Tipe Semester</span>
          <select
            value={taSemType}
            onChange={(e) => applyTaPreset(taYear, e.target.value as '1' | '2' | '3')}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="1">1 — Ganjil</option>
            <option value="2">2 — Genap</option>
            <option value="3">3 — Semester Pendek</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[11px]">
          <span className="font-mono font-bold uppercase text-zinc-500">Kode TA (5 Digit)</span>
          <input
            type="text"
            required
            placeholder="Cth. 20261"
            value={kodeTa}
            onChange={(e) => setKodeTa(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-mono"
          />
        </label>
        <label className="space-y-1 text-[11px]">
          <span className="font-mono font-bold uppercase text-zinc-500">Nama Semester</span>
          <input
            type="text"
            required
            placeholder="Ganjil 2026/2027"
            value={namaTa}
            onChange={(e) => setNamaTa(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </label>
      </div>
      <div className="text-[10px] font-mono text-zinc-500 -mt-1">{taBreakdown}</div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[11px]">
          <span className="font-mono font-bold uppercase text-zinc-500">Mulai Masa KRS</span>
          <input
            type="datetime-local"
            required
            value={krsStart}
            onChange={(e) => setKrsStart(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </label>
        <label className="space-y-1 text-[11px]">
          <span className="font-mono font-bold uppercase text-zinc-500">Selesai Masa KRS</span>
          <input
            type="datetime-local"
            required
            value={krsEnd}
            onChange={(e) => setKrsEnd(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </label>
      </div>

      <button
        type="submit"
        className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
      >
        Simpan Tahun Akademik
      </button>

      {tahuns.length > 0 && (
        <div className="pt-3 border-t border-zinc-200 space-y-1.5 max-h-40 overflow-y-auto">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
            Daftar Tahun Akademik ({tahuns.length})
          </div>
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
  );
}
