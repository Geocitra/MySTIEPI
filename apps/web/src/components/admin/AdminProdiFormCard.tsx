import { CreateProdiSchema, suggestProdiAbbr } from '@mystiepi/shared';
import { useState, type FormEvent } from 'react';
import { adminApi } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';

interface AdminProdiFormCardProps {
  prodis: ProdiItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminProdiFormCard({
  prodis,
  onRefresh,
  onError,
  onNotice,
}: AdminProdiFormCardProps) {
  const [kodeProdi, setKodeProdi] = useState('');
  const [kodeEdited, setKodeEdited] = useState(false);
  const [namaProdi, setNamaProdi] = useState('');
  const [jenjangProdi, setJenjangProdi] = useState<'D3' | 'S1' | 'S2'>('S1');

  const handleCreateProdi = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateProdiSchema, {
      kode_prodi: kodeProdi,
      nama_prodi: namaProdi,
      jenjang: jenjangProdi,
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.createProdi(parsed.data);
      onNotice('Program studi berhasil ditambahkan.');
      setKodeProdi('');
      setKodeEdited(false);
      setNamaProdi('');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat prodi');
    }
  };

  return (
    <form
      onSubmit={handleCreateProdi}
      className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
    >
      <div>
        <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
          LANGKAH 1 // FONDASI PRODI
        </div>
        <h2 className="font-display font-bold text-base uppercase">Tambah Program Studi</h2>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[11px]">
          <span className="font-mono font-bold uppercase text-zinc-500">Kode Prodi</span>
          <input
            type="text"
            required
            placeholder="Cth. MNJ"
            value={kodeProdi}
            onChange={(e) => {
              setKodeEdited(true);
              setKodeProdi(e.target.value);
            }}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
        </label>
        <label className="space-y-1 text-[11px]">
          <span className="font-mono font-bold uppercase text-zinc-500">Jenjang</span>
          <select
            value={jenjangProdi}
            onChange={(e) => setJenjangProdi(e.target.value as 'D3' | 'S1' | 'S2')}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="S1">S1</option>
            <option value="D3">D3</option>
            <option value="S2">S2</option>
          </select>
        </label>
      </div>

      <label className="block space-y-1 text-[11px]">
        <span className="font-mono font-bold uppercase text-zinc-500">Nama Program Studi</span>
        <input
          type="text"
          required
          placeholder="Cth. S1 Manajemen"
          value={namaProdi}
          onChange={(e) => {
            const nextNama = e.target.value;
            setNamaProdi(nextNama);
            if (!kodeEdited && nextNama.trim().length >= 3) {
              setKodeProdi(suggestProdiAbbr(nextNama));
            }
          }}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <span className="text-[10px] text-zinc-500">
          Kode Prodi otomatis disarankan dari nama prodi (bisa diedit manual).
        </span>
      </label>

      <button
        type="submit"
        className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
      >
        Simpan Prodi
      </button>

      {prodis.length > 0 && (
        <div className="pt-3 border-t border-zinc-200 space-y-1.5 max-h-40 overflow-y-auto">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
            Program Studi Terdaftar ({prodis.length})
          </div>
          {prodis.map((p) => (
            <div key={p.id} className="flex items-center justify-between text-xs">
              <span>
                <strong>{p.kodeProdi}</strong> — {p.jenjang} {p.namaProdi}
              </span>
              <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Aktif
              </span>
            </div>
          ))}
        </div>
      )}
    </form>
  );
}
