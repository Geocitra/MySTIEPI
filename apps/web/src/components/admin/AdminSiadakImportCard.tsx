import { SiadakImportKrsSchema } from '@mystiepi/shared';
import { useState, type FormEvent } from 'react';
import { adminApi } from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminSiadakImportCardProps {
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminSiadakImportCard({
  onRefresh,
  onError,
  onNotice,
}: AdminSiadakImportCardProps) {
  const [siadakText, setSiadakText] = useState('');

  const handleSiadakImport = async (e: FormEvent) => {
    e.preventDefault();
    const lines = siadakText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const rows = lines.map((line) => {
      const [nim, kode_mk, kode_tahun_akademik, nama_kelas] = line
        .split(',')
        .map((c) => c.trim());
      return { nim, kode_mk, kode_tahun_akademik, nama_kelas: nama_kelas || 'A' };
    });

    const parsed = validateWithSchema(SiadakImportKrsSchema, { rows });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      const res = await adminApi.siadakImportKrs(parsed.data);
      onNotice(
        `Import KRS SIADAK selesai (${res.data.importedCount ?? rows.length} baris diproses).`
      );
      setSiadakText('');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal import KRS SIADAK');
    }
  };

  return (
    <form
      onSubmit={handleSiadakImport}
      className="md:col-span-2 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
    >
      <h2 className="font-display font-bold text-base uppercase">
        Import KRS SIADAK (Batch CSV)
      </h2>
      <p className="text-xs text-zinc-500">
        Format per baris: <code>nim,kode_mk,kode_tahun_akademik,nama_kelas</code> (contoh:{' '}
        <code>202601001,MNJ101,20261,A</code>).
      </p>
      <textarea
        required
        rows={3}
        value={siadakText}
        onChange={(e) => setSiadakText(e.target.value)}
        placeholder="202601001,MNJ101,20261,A"
        className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-mono"
      />
      <button
        type="submit"
        className="px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
      >
        Import KRS Batch
      </button>
    </form>
  );
}
