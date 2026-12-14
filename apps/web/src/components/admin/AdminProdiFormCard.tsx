import { CreateProdiSchema } from '@mystiepi/shared';
import { useState, type FormEvent } from 'react';
import { adminApi } from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminProdiFormCardProps {
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminProdiFormCard({
  onRefresh,
  onError,
  onNotice,
}: AdminProdiFormCardProps) {
  const [kodeProdi, setKodeProdi] = useState('');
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
      <h2 className="font-display font-bold text-base uppercase">Tambah Program Studi</h2>
      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          required
          placeholder="Kode (cth. MNJ)"
          value={kodeProdi}
          onChange={(e) => setKodeProdi(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <select
          value={jenjangProdi}
          onChange={(e) => setJenjangProdi(e.target.value as 'D3' | 'S1' | 'S2')}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        >
          <option value="S1">S1</option>
          <option value="D3">D3</option>
          <option value="S2">S2</option>
        </select>
      </div>
      <input
        type="text"
        required
        placeholder="Nama Program Studi"
        value={namaProdi}
        onChange={(e) => setNamaProdi(e.target.value)}
        className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
      />
      <button
        type="submit"
        className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
      >
        Simpan Prodi
      </button>
    </form>
  );
}
