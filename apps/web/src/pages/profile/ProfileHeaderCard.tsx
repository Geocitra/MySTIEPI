import { Camera, Edit3, ShieldAlert } from 'lucide-react';
import { UserAvatar } from '../../components/common/UserAvatar';
import type { StudentProfileDetailDto } from '../../lib/api';

interface ProfileHeaderCardProps {
  detail: StudentProfileDetailDto;
  avatarUploading: boolean;
  onUploadAvatar: (file: File | undefined) => void;
  onEditContact: () => void;
  onOpenDataChange: () => void;
  pendingRequestCount: number;
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-2 border-b border-zinc-100 last:border-b-0">
      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
        {label}
      </div>
      <div className="text-xs font-semibold text-[#18181B] mt-0.5 break-words">{value}</div>
    </div>
  );
}

export function ProfileHeaderCard({
  detail,
  avatarUploading,
  onUploadAvatar,
  onEditContact,
  onOpenDataChange,
  pendingRequestCount,
}: ProfileHeaderCardProps) {
  return (
    <aside className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-4 lg:sticky lg:top-20">
      <div className="flex flex-col items-center text-center pb-4 border-b border-zinc-200">
        <div className="relative">
          <UserAvatar
            name={detail.user.namaLengkap}
            avatarUrl={detail.user.avatarUrl}
            className="w-20 h-20 rounded-2xl border border-zinc-200 shadow-xs"
            textClassName="text-2xl"
          />
          <label
            className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#18181B] text-white flex items-center justify-center cursor-pointer hover:bg-[#1D4ED8] transition-colors shadow-sm"
            title="Ganti Foto Profil"
          >
            <Camera className="w-3.5 h-3.5" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={avatarUploading}
              onChange={(e) => onUploadAvatar(e.target.files?.[0])}
            />
          </label>
        </div>

        <div className="mt-3 font-mono text-xs font-bold text-[#1D4ED8] tracking-wider">
          {detail.nim}
        </div>
        <h2 className="font-display font-extrabold text-lg text-[#18181B] leading-snug mt-0.5">
          {detail.user.namaLengkap.toUpperCase()}
        </h2>
        <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-[10px] font-bold uppercase">
          {detail.statusAkademik}
        </div>
      </div>

      <div className="space-y-0.5">
        <MetaRow label="Angkatan / Batch" value={String(detail.angkatan)} />
        <MetaRow
          label="Masa Registrasi Awal"
          value={detail.masaRegistrasiAwal || `${detail.angkatan} Ganjil`}
        />
        <MetaRow
          label="Unit Kampus / Daerah"
          value={detail.unitKampus || '24 - STIEPI Padang'}
        />
        <MetaRow
          label="Jenjang Pendidikan"
          value={`${detail.prodi.jenjang} - Strata/Diploma`}
        />
        <MetaRow
          label="Fakultas"
          value={detail.prodi.fakultas || 'Fakultas Ekonomi & Bisnis'}
        />
        <MetaRow
          label="Kode & Nama Program Studi"
          value={`${detail.prodi.kodeProdi} - ${detail.prodi.namaProdi}`}
        />
        <MetaRow
          label="Layanan Studi"
          value={detail.layananStudi || 'Reguler (Non Paket)'}
        />
        <MetaRow label="Pokjar / Kelompok Belajar" value={detail.pokjar || '-'} />
      </div>

      <div className="pt-2 space-y-2">
        <button
          type="button"
          onClick={onEditContact}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1D4ED8] hover:bg-blue-700 text-white px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit Informasi Kontak
        </button>
        <button
          type="button"
          onClick={onOpenDataChange}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-zinc-300 bg-white hover:bg-zinc-50 text-[#18181B] px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
          Ajukan Perubahan Data Vital
          {pendingRequestCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono text-[10px]">
              {pendingRequestCount}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
