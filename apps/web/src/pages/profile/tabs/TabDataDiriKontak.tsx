import { Lock, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { studentProfileApi, type StudentProfileDetailDto } from '../../../lib/api';

interface TabDataDiriKontakProps {
  detail: StudentProfileDetailDto;
  editingContact: boolean;
  setEditingContact: (v: boolean) => void;
  onUpdated: (next: StudentProfileDetailDto) => void;
  onOpenDataChange: () => void;
}

function ReadField({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-2.5 border-b border-zinc-100 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-center">
      <div className="sm:col-span-5 text-xs font-medium text-zinc-500">{label}</div>
      <div className="sm:col-span-7 text-xs font-semibold text-[#18181B] break-words">{value}</div>
    </div>
  );
}

export function TabDataDiriKontak({
  detail,
  editingContact,
  setEditingContact,
  onUpdated,
  onOpenDataChange,
}: TabDataDiriKontakProps) {
  const b = detail.biodata;
  const [alamatLengkap, setAlamatLengkap] = useState(b?.alamatLengkap ?? '');
  const [noTelpRumah, setNoTelpRumah] = useState(b?.noTelpRumah ?? '');
  const [noTelpKantor, setNoTelpKantor] = useState(b?.noTelpKantor ?? '');
  const [noHp2, setNoHp2] = useState(b?.noHp2 ?? '');
  const [noKontakKerabat, setNoKontakKerabat] = useState(b?.noKontakKerabat ?? '');
  const [emailAlternatif, setEmailAlternatif] = useState(b?.emailAlternatif ?? '');
  const [akunFb, setAkunFb] = useState(b?.akunFb ?? '');
  const [akunIg, setAkunIg] = useState(b?.akunIg ?? '');
  const [akunTw, setAkunTw] = useState(b?.akunTw ?? '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await studentProfileApi.updateContactAndSurvey({
        alamat_lengkap: alamatLengkap,
        no_telp_rumah: noTelpRumah,
        no_telp_kantor: noTelpKantor,
        no_hp_2: noHp2,
        no_kontak_kerabat: noKontakKerabat,
        email_alternatif: emailAlternatif,
        akun_fb: akunFb,
        akun_ig: akunIg,
        akun_tw: akunTw,
      });
      onUpdated(res.data);
      setEditingContact(false);
      setMsg('Informasi kontak & media sosial berhasil disimpan.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Gagal menyimpan kontak');
    } finally {
      setSaving(false);
    }
  };

  const formattedBirthDate = b?.tanggalLahir
    ? new Date(b.tanggalLahir).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '-';

  return (
    <div className="space-y-6">
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
          {msg}
        </div>
      )}
      {err && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {err}
        </div>
      )}

      {/* Seksi 1: Data Diri Mahasiswa */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200">
          <h3 className="font-display font-extrabold text-sm text-[#18181B]">
            1. Data Diri Mahasiswa
          </h3>
          <button
            type="button"
            onClick={onOpenDataChange}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full hover:bg-amber-100 cursor-pointer"
          >
            <Lock className="w-3 h-3" />
            Perubahan via Admin Akademik
          </button>
        </div>

        <div className="mt-2">
          <ReadField label="Nomor Induk Kependudukan / Paspor" value={b?.nik || '-'} />
          <ReadField label="Tempat Lahir" value={b?.tempatLahir || '-'} />
          <ReadField label="Tanggal Lahir" value={formattedBirthDate} />
          <ReadField label="Agama" value={b?.agama || '-'} />
          <ReadField label="Jenis Kelamin" value={b?.jenisKelamin || '-'} />
          <ReadField label="Kewarganegaraan" value={b?.kewarganegaraan || 'WNI'} />
          <ReadField label="Nama Ibu Kandung" value={b?.namaIbu || '-'} />
        </div>
      </section>

      {/* Seksi 2: Informasi Kontak */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200">
          <h3 className="font-display font-extrabold text-sm text-[#18181B]">
            2. Informasi Kontak &amp; Media Sosial
          </h3>
          <button
            type="button"
            onClick={() => setEditingContact(!editingContact)}
            className="font-mono text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            {editingContact ? 'Batal Edit' : 'Ubah Kontak'}
          </button>
        </div>

        {!editingContact ? (
          <div className="mt-2">
            <ReadField label="Alamat Lengkap" value={b?.alamatLengkap || '-'} />
            <ReadField label="No. Telp Rumah" value={b?.noTelpRumah || '-'} />
            <ReadField label="No. Telp Kantor" value={b?.noTelpKantor || '-'} />
            <ReadField label="No. Handphone Utama" value={detail.user.noHp || '-'} />
            <ReadField label="No. Handphone 2" value={b?.noHp2 || '-'} />
            <ReadField label="No. Kontak Kerabat" value={b?.noKontakKerabat || '-'} />
            <ReadField label="Email Kampus" value={detail.user.email} />
            <ReadField label="Email Alternatif" value={b?.emailAlternatif || '-'} />
            <ReadField label="Akun Facebook" value={b?.akunFb || '-'} />
            <ReadField label="Akun Instagram" value={b?.akunIg || '-'} />
            <ReadField label="Akun Twitter / X" value={b?.akunTw || '-'} />
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-4 space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 mb-1">Alamat Lengkap</label>
              <textarea
                rows={2}
                value={alamatLengkap}
                onChange={(e) => setAlamatLengkap(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">No. Telp Rumah</label>
                <input
                  type="text"
                  value={noTelpRumah}
                  onChange={(e) => setNoTelpRumah(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">No. Telp Kantor</label>
                <input
                  type="text"
                  value={noTelpKantor}
                  onChange={(e) => setNoTelpKantor(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">No. Handphone 2</label>
                <input
                  type="text"
                  value={noHp2}
                  onChange={(e) => setNoHp2(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">No. Kontak Kerabat</label>
                <input
                  type="text"
                  value={noKontakKerabat}
                  onChange={(e) => setNoKontakKerabat(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">Email Alternatif</label>
                <input
                  type="email"
                  value={emailAlternatif}
                  onChange={(e) => setEmailAlternatif(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">Akun Facebook</label>
                <input
                  type="text"
                  value={akunFb}
                  onChange={(e) => setAkunFb(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">Akun Instagram</label>
                <input
                  type="text"
                  value={akunIg}
                  onChange={(e) => setAkunIg(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">Akun Twitter / X</label>
                <input
                  type="text"
                  value={akunTw}
                  onChange={(e) => setAkunTw(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] hover:bg-blue-700 text-white px-5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Menyimpan...' : 'Simpan Informasi Kontak'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
