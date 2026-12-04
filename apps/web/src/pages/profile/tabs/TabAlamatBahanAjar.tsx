import { PackageCheck, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { studentProfileApi, type StudentProfileDetailDto } from '../../../lib/api';

interface TabAlamatBahanAjarProps {
  detail: StudentProfileDetailDto;
  onUpdated: (next: StudentProfileDetailDto) => void;
}

export function TabAlamatBahanAjar({ detail, onUpdated }: TabAlamatBahanAjarProps) {
  const [alamatBahanAjar, setAlamatBahanAjar] = useState(
    detail.biodata?.alamatBahanAjar ?? detail.biodata?.alamatLengkap ?? ''
  );
  const [pokjar, setPokjar] = useState(detail.pokjar ?? '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await studentProfileApi.updateContactAndSurvey({
        alamat_bahan_ajar: alamatBahanAjar,
        pokjar,
      });
      onUpdated(res.data);
      setMsg('Alamat pengiriman bahan ajar berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex items-start gap-3 pb-3 border-b border-zinc-200">
        <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
          <PackageCheck className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display font-extrabold text-sm text-[#18181B]">
            5. Alamat Pengiriman Bahan Ajar
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Alamat pengiriman modul cetak/bahan ajar dapat disesuaikan sebelum masa registrasi mata
            kuliah ditutup.
          </p>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
          {msg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-zinc-600">
              Alamat Lengkap Pengiriman Bahan Ajar
            </label>
            {detail.biodata?.alamatLengkap && (
              <button
                type="button"
                onClick={() => setAlamatBahanAjar(detail.biodata?.alamatLengkap ?? '')}
                className="font-mono text-[10px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Samakan dengan Alamat Domisili
              </button>
            )}
          </div>
          <textarea
            rows={3}
            value={alamatBahanAjar}
            onChange={(e) => setAlamatBahanAjar(e.target.value)}
            placeholder="Masukkan alamat lengkap pengiriman bahan ajar beserta kode pos..."
            className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-zinc-600 mb-1">
            Kelompok Belajar (Pokjar) / Titik Ambil (Opsional)
          </label>
          <input
            type="text"
            value={pokjar}
            onChange={(e) => setPokjar(e.target.value)}
            placeholder="Contoh: Pokjar Padang Utara"
            className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] hover:bg-blue-700 text-white px-5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : 'Simpan Alamat Bahan Ajar'}
          </button>
        </div>
      </form>
    </section>
  );
}
