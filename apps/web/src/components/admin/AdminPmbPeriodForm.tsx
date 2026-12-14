import { PMB_JALURS, type PmbJalur } from '@mystiepi/shared';
import { CalendarPlus, PlusCircle } from 'lucide-react';
import type { FormEvent } from 'react';
import type { TahunAkademikItem } from '../../lib/adminApi';

interface AdminPmbPeriodFormProps {
  tahuns: TahunAkademikItem[];
  taId: string;
  jalur: PmbJalur;
  namaGelombang: string;
  biayaPendaftaran: number;
  biayaDaftarUlang: number;
  openAt: string;
  closeAt: string;
  requiresCbt: boolean;
  onTaIdChange: (v: string) => void;
  onJalurChange: (v: PmbJalur) => void;
  onNamaGelombangChange: (v: string) => void;
  onBiayaPendaftaranChange: (v: number) => void;
  onBiayaDaftarUlangChange: (v: number) => void;
  onOpenAtChange: (v: string) => void;
  onCloseAtChange: (v: string) => void;
  onRequiresCbtChange: (v: boolean) => void;
  onSubmit: (e: FormEvent) => void;
}

export function AdminPmbPeriodForm({
  tahuns,
  taId,
  jalur,
  namaGelombang,
  biayaPendaftaran,
  biayaDaftarUlang,
  openAt,
  closeAt,
  requiresCbt,
  onTaIdChange,
  onJalurChange,
  onNamaGelombangChange,
  onBiayaPendaftaranChange,
  onBiayaDaftarUlangChange,
  onOpenAtChange,
  onCloseAtChange,
  onRequiresCbtChange,
  onSubmit,
}: AdminPmbPeriodFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs"
    >
      <div className="flex items-center gap-2">
        <CalendarPlus className="w-4 h-4 text-[#DC171F]" />
        <h2 className="font-display font-extrabold text-base uppercase">
          Buat Gelombang PMB Baru
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select
          required
          value={taId}
          onChange={(e) => onTaIdChange(e.target.value)}
          aria-label="Tahun Akademik Gelombang PMB"
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        >
          {tahuns.map((t) => (
            <option key={t.id} value={t.id}>
              {t.kode} - {t.nama}
            </option>
          ))}
        </select>
        <select
          value={jalur}
          onChange={(e) => onJalurChange(e.target.value as PmbJalur)}
          aria-label="Jalur PMB"
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        >
          {PMB_JALURS.map((j) => (
            <option key={j} value={j}>
              {j.toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      <input
        type="text"
        required
        value={namaGelombang}
        onChange={(e) => onNamaGelombangChange(e.target.value)}
        placeholder="Nama Gelombang (mis. Gelombang 2 Reguler 2026)"
        className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
      />

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-zinc-500">
            Biaya Pendaftaran (Rp)
          </span>
          <input
            type="number"
            min={0}
            value={biayaPendaftaran}
            onChange={(e) => onBiayaPendaftaranChange(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-zinc-500">
            Biaya Daftar Ulang (Rp)
          </span>
          <input
            type="number"
            min={0}
            value={biayaDaftarUlang}
            onChange={(e) => onBiayaDaftarUlangChange(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-zinc-500">Buka Pendaftaran</span>
          <input
            type="datetime-local"
            required
            value={openAt}
            onChange={(e) => onOpenAtChange(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-zinc-500">Tutup Pendaftaran</span>
          <input
            type="datetime-local"
            required
            value={closeAt}
            onChange={(e) => onCloseAtChange(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
        </label>
      </div>

      <label className="flex items-center gap-2 font-medium text-zinc-700 cursor-pointer">
        <input
          type="checkbox"
          checked={requiresCbt}
          onChange={(e) => onRequiresCbtChange(e.target.checked)}
        />
        Wajib Tes Seleksi CBT Online (`pmb_seleksi`)
      </label>

      <button
        type="submit"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
      >
        <PlusCircle className="w-3.5 h-3.5" /> Buat Gelombang PMB
      </button>
    </form>
  );
}
