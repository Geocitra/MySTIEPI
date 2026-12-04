import { Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { studentProfileApi, type StudentProfileDetailDto } from '../../../lib/api';

interface TabPendidikanTambahanProps {
  detail: StudentProfileDetailDto;
  onUpdated: (next: StudentProfileDetailDto) => void;
}

function ReadRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-2.5 border-b border-zinc-100 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-center">
      <div className="sm:col-span-5 text-xs font-medium text-zinc-500">{label}</div>
      <div className="sm:col-span-7 text-xs font-semibold text-[#18181B] break-words">{value}</div>
    </div>
  );
}

export function TabPendidikanTambahan({ detail, onUpdated }: TabPendidikanTambahanProps) {
  const b = detail.biodata;
  const [editing, setEditing] = useState(false);
  const [statusPekerjaan, setStatusPekerjaan] = useState(b?.statusPekerjaan ?? '');
  const [sumberInformasi, setSumberInformasi] = useState(b?.sumberInformasi ?? '');
  const [tujuanMasuk, setTujuanMasuk] = useState(b?.tujuanMasuk ?? '');
  const [rencanaLamaStudi, setRencanaLamaStudi] = useState(b?.rencanaLamaStudi ?? '');
  const [namaBank, setNamaBank] = useState(b?.namaBank ?? '');
  const [nomorRekening, setNomorRekening] = useState(b?.nomorRekening ?? '');
  const [namaPemilikRekening, setNamaPemilikRekening] = useState(b?.namaPemilikRekening ?? '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await studentProfileApi.updateContactAndSurvey({
        status_pekerjaan: statusPekerjaan,
        sumber_informasi: sumberInformasi,
        tujuan_masuk: tujuanMasuk,
        rencana_lama_studi: rencanaLamaStudi,
        nama_bank: namaBank,
        nomor_rekening: nomorRekening,
        nama_pemilik_rekening: namaPemilikRekening,
      });
      onUpdated(res.data);
      setEditing(false);
      setMsg('Informasi tambahan & rekening berhasil diperbarui.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
          {msg}
        </div>
      )}

      {/* Seksi 3: Pendidikan Terakhir & Informasi Akademik */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
        <h3 className="font-display font-extrabold text-sm text-[#18181B] pb-3 border-b border-zinc-200">
          3. Pendidikan Terakhir &amp; Informasi Alih Kredit (RPL)
        </h3>
        <div className="mt-2">
          <ReadRow label="Jenjang Pendidikan Terakhir" value={b?.jenjangPendidikanTerakhir || '-'} />
          <ReadRow label="Pernah Kuliah" value={b?.pernahKuliah ? 'Ya' : 'Tidak'} />
          <ReadRow label="Nomor Ijazah" value={b?.nomorIjazah || '-'} />
          <ReadRow label="Tahun Ijazah SMA" value={b?.tahunIjazahSma || '-'} />
          <ReadRow label="Jurusan SMA/SMK" value={b?.jurusanSma || '-'} />
          <ReadRow label="Tahun Ijazah Pendidikan Akhir" value={b?.tahunIjazahAkhir || '-'} />
          <ReadRow label="Nilai NEM / IPK" value={b?.nilaiNemIpk || '-'} />
          <ReadRow
            label="Mengajukan Alih Kredit (RPL)?"
            value={b?.ajukanAlihKredit ? 'Ya' : 'Tidak'}
          />
          <ReadRow label="Nama Perguruan Tinggi Asal" value={b?.namaPtAsal || '-'} />
        </div>
      </section>

      {/* Seksi 4: Informasi Tambahan */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200">
          <h3 className="font-display font-extrabold text-sm text-[#18181B]">
            4. Informasi Tambahan &amp; Rekening Bank
          </h3>
          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="font-mono text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            {editing ? 'Batal' : 'Ubah Info Tambahan'}
          </button>
        </div>

        {!editing ? (
          <div className="mt-2">
            <ReadRow label="Status Pekerjaan" value={b?.statusPekerjaan || '-'} />
            <ReadRow label="Sumber Informasi Kampus" value={b?.sumberInformasi || '-'} />
            <ReadRow label="Tujuan Masuk Kuliah" value={b?.tujuanMasuk || '-'} />
            <ReadRow label="Rencana Lama Studi" value={b?.rencanaLamaStudi || '-'} />
            <ReadRow label="Nama Bank" value={b?.namaBank || '-'} />
            <ReadRow label="Nomor Rekening" value={b?.nomorRekening || '-'} />
            <ReadRow label="Nama Pemilik Rekening" value={b?.namaPemilikRekening || '-'} />
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">Status Pekerjaan</label>
              <input
                type="text"
                value={statusPekerjaan}
                onChange={(e) => setStatusPekerjaan(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">Sumber Informasi</label>
              <input
                type="text"
                value={sumberInformasi}
                onChange={(e) => setSumberInformasi(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">Tujuan Masuk</label>
              <input
                type="text"
                value={tujuanMasuk}
                onChange={(e) => setTujuanMasuk(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">Rencana Lama Studi</label>
              <input
                type="text"
                value={rencanaLamaStudi}
                onChange={(e) => setRencanaLamaStudi(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">Nama Bank</label>
              <input
                type="text"
                value={namaBank}
                onChange={(e) => setNamaBank(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">Nomor Rekening</label>
              <input
                type="text"
                value={nomorRekening}
                onChange={(e) => setNomorRekening(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                Nama Pemilik Rekening
              </label>
              <input
                type="text"
                value={namaPemilikRekening}
                onChange={(e) => setNamaPemilikRekening(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] hover:bg-blue-700 text-white px-5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Menyimpan...' : 'Simpan Info Tambahan'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
