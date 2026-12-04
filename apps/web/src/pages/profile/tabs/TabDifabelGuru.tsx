import { Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { studentProfileApi, type StudentProfileDetailDto } from '../../../lib/api';

interface TabDifabelGuruProps {
  detail: StudentProfileDetailDto;
  onUpdated: (next: StudentProfileDetailDto) => void;
}

export function TabDifabelGuru({ detail, onUpdated }: TabDifabelGuruProps) {
  const b = detail.biodata;
  const [isDifabel, setIsDifabel] = useState(b?.isDifabel ?? false);
  const [kategoriDifabel, setKategoriDifabel] = useState(b?.kategoriDifabel ?? '');
  const [pakaiAlatBantu, setPakaiAlatBantu] = useState(b?.pakaiAlatBantu ?? false);

  const [isGuru, setIsGuru] = useState(b?.isGuru ?? false);
  const [noNuptk, setNoNuptk] = useState(b?.noNuptk ?? '');
  const [tingkatMengajar, setTingkatMengajar] = useState(b?.tingkatMengajar ?? 'Tidak Mengajar');
  const [bidangStudiGuru, setBidangStudiGuru] = useState(b?.bidangStudiGuru ?? '');
  const [tempatMengajar, setTempatMengajar] = useState(b?.tempatMengajar ?? '');
  const [lamaMengajarTahun, setLamaMengajarTahun] = useState(b?.lamaMengajarTahun ?? 0);
  const [statusGuru, setStatusGuru] = useState(b?.statusGuru ?? 'Bukan Guru');

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await studentProfileApi.updateContactAndSurvey({
        is_difabel: isDifabel,
        kategori_difabel: isDifabel ? kategoriDifabel : null,
        pakai_alat_bantu: isDifabel ? pakaiAlatBantu : false,
        is_guru: isGuru,
        no_nuptk: isGuru ? noNuptk : null,
        tingkat_mengajar: isGuru ? tingkatMengajar : 'Tidak Mengajar',
        bidang_studi_guru: isGuru ? bidangStudiGuru : null,
        tempat_mengajar: isGuru ? tempatMengajar : null,
        lama_mengajar_tahun: isGuru ? Number(lamaMengajarTahun) : 0,
        status_guru: isGuru ? statusGuru : 'Bukan Guru',
      });
      onUpdated(res.data);
      setMsg('Data pendataan difabel & guru berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
          {msg}
        </div>
      )}

      {/* Seksi 6: Pendataan Difabel */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-4">
        <h3 className="font-display font-extrabold text-sm text-[#18181B] pb-3 border-b border-zinc-200">
          6. Pendataan Difabel &amp; Kebutuhan Khusus
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <div className="font-semibold text-zinc-700 mb-2">Apakah Anda Difabel?</div>
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={isDifabel}
                  onChange={() => setIsDifabel(true)}
                />
                Ya
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={!isDifabel}
                  onChange={() => setIsDifabel(false)}
                />
                Tidak
              </label>
            </div>
          </div>

          <div>
            <div className="font-semibold text-zinc-700 mb-2">Menggunakan Alat Bantu?</div>
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  disabled={!isDifabel}
                  checked={pakaiAlatBantu}
                  onChange={() => setPakaiAlatBantu(true)}
                />
                Ya
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  disabled={!isDifabel}
                  checked={!pakaiAlatBantu}
                  onChange={() => setPakaiAlatBantu(false)}
                />
                Tidak
              </label>
            </div>
          </div>

          {isDifabel && (
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                Kategori Difabel
              </label>
              <input
                type="text"
                value={kategoriDifabel}
                onChange={(e) => setKategoriDifabel(e.target.value)}
                placeholder="Contoh: Tunanetra, Tunarungu, Tunadaksa"
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
          )}
        </div>
      </section>

      {/* Seksi 7: Pendataan Guru */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-4">
        <h3 className="font-display font-extrabold text-sm text-[#18181B] pb-3 border-b border-zinc-200">
          7. Pendataan Guru / Tenaga Pendidik
        </h3>

        <div className="text-xs space-y-4">
          <div>
            <div className="font-semibold text-zinc-700 mb-2">Apakah Anda seorang guru?</div>
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={isGuru} onChange={() => setIsGuru(true)} />
                Ya
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={!isGuru} onChange={() => setIsGuru(false)} />
                Tidak
              </label>
            </div>
          </div>

          {isGuru && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">Nomor NUPTK</label>
                <input
                  type="text"
                  value={noNuptk}
                  onChange={(e) => setNoNuptk(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Tingkat Pendidikan Yang Diajarkan
                </label>
                <input
                  type="text"
                  value={tingkatMengajar}
                  onChange={(e) => setTingkatMengajar(e.target.value)}
                  placeholder="SD / SMP / SMA / SMK"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Bidang Studi Yang Diajarkan
                </label>
                <input
                  type="text"
                  value={bidangStudiGuru}
                  onChange={(e) => setBidangStudiGuru(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Tempat Mengajar
                </label>
                <input
                  type="text"
                  value={tempatMengajar}
                  onChange={(e) => setTempatMengajar(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Lama Mengajar (Tahun)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={lamaMengajarTahun}
                  onChange={(e) => setLamaMengajarTahun(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">Status Guru</label>
                <input
                  type="text"
                  value={statusGuru}
                  onChange={(e) => setStatusGuru(e.target.value)}
                  placeholder="ASN / PPPK / Honorer / Tetap Yayasan"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] hover:bg-blue-700 text-white px-5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Menyimpan...' : 'Simpan Pendataan'}
        </button>
      </div>
    </form>
  );
}
