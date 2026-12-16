import {
  ACADEMY_CATEGORIES,
  CERTIFICATE_TYPES,
  PROGRAM_AUDIENCES,
  PROGRAM_KINDS,
  TRAINING_DELIVERY_MODES,
  type AcademyCategory,
  type CertificateType,
  type ProgramAudience,
  type ProgramKind,
  type TrainingDeliveryMode,
} from '@mystiepi/shared';
import { PlusCircle, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AdminSkemaItem } from '../../lib/adminApi';

interface AdminAcademySkemaFormCardProps {
  editingSkemaId: string | null;
  kode: string;
  setKode: (v: string) => void;
  nama: string;
  setNama: (v: string) => void;
  deskripsi: string;
  setDeskripsi: (v: string) => void;
  kategori: AcademyCategory;
  setKategori: (v: AcademyCategory) => void;
  certType: CertificateType;
  setCertType: (v: CertificateType) => void;
  programKind: ProgramKind;
  setProgramKind: (v: ProgramKind) => void;
  deliveryMode: TrainingDeliveryMode;
  setDeliveryMode: (v: TrainingDeliveryMode) => void;
  audience: ProgramAudience;
  setAudience: (v: ProgramAudience) => void;
  lokasiOffline: string;
  setLokasiOffline: (v: string) => void;
  jadwalMulai: string;
  setJadwalMulai: (v: string) => void;
  jadwalSelesai: string;
  setJadwalSelesai: (v: string) => void;
  prereqId: string;
  setPrereqId: (v: string) => void;
  externalUrl: string;
  setExternalUrl: (v: string) => void;
  issuer: string;
  setIssuer: (v: string) => void;
  lspSchemeCode: string;
  setLspSchemeCode: (v: string) => void;
  isCountedForGraduation: boolean;
  setIsCountedForGraduation: (v: boolean) => void;
  biaya: number;
  setBiaya: (v: number) => void;
  durasi: number;
  setDurasi: (v: number) => void;
  passingGrade: number;
  setPassingGrade: (v: number) => void;
  maxAttempts: number;
  setMaxAttempts: (v: number) => void;
  masaBerlakuBulan: string;
  setMasaBerlakuBulan: (v: string) => void;
  trainingOptions: AdminSkemaItem[];
  onResetForm: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function AdminAcademySkemaFormCard({
  editingSkemaId,
  kode,
  setKode,
  nama,
  setNama,
  deskripsi,
  setDeskripsi,
  kategori,
  setKategori,
  certType,
  setCertType,
  programKind,
  setProgramKind,
  deliveryMode,
  setDeliveryMode,
  audience,
  setAudience,
  lokasiOffline,
  setLokasiOffline,
  jadwalMulai,
  setJadwalMulai,
  jadwalSelesai,
  setJadwalSelesai,
  prereqId,
  setPrereqId,
  externalUrl,
  setExternalUrl,
  issuer,
  setIssuer,
  lspSchemeCode,
  setLspSchemeCode,
  isCountedForGraduation,
  setIsCountedForGraduation,
  biaya,
  setBiaya,
  durasi,
  setDurasi,
  passingGrade,
  setPassingGrade,
  maxAttempts,
  setMaxAttempts,
  masaBerlakuBulan,
  setMasaBerlakuBulan,
  trainingOptions,
  onResetForm,
  onSubmit,
}: AdminAcademySkemaFormCardProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleFormSubmit = async (e: FormEvent) => {
    setSubmitting(true);
    try {
      await Promise.resolve(onSubmit(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleFormSubmit(e)}
      className="lg:col-span-5 bg-white border border-zinc-200 rounded-3xl p-6 space-y-3 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-[#DC171F]" />
          <h2 className="font-display font-bold text-lg uppercase">
            {editingSkemaId ? 'Edit Skema' : 'Buat Program Pelatihan / LSP'}
          </h2>
        </div>
        {editingSkemaId && (
          <button
            type="button"
            onClick={onResetForm}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-100 font-mono text-[10px] font-bold uppercase cursor-pointer"
          >
            <X className="w-3 h-3" /> Batal
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          required
          disabled={Boolean(editingSkemaId)}
          placeholder="Kode (cth. TRN-01)"
          value={kode}
          onChange={(e) => setKode(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 disabled:opacity-60"
        />
        <select
          value={programKind}
          onChange={(e) => setProgramKind(e.target.value as ProgramKind)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 font-bold"
        >
          {PROGRAM_KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>

      <input
        type="text"
        required
        placeholder="Nama Program / Skema"
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
      />

      <textarea
        rows={2}
        placeholder="Deskripsi program / unit kompetensi (opsional)"
        value={deskripsi}
        onChange={(e) => setDeskripsi(e.target.value)}
        className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
      />

      <div className="grid grid-cols-2 gap-2">
        <select
          value={deliveryMode}
          onChange={(e) => setDeliveryMode(e.target.value as TrainingDeliveryMode)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        >
          {TRAINING_DELIVERY_MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={audience}
          onChange={(e) => setAudience(e.target.value as ProgramAudience)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        >
          {PROGRAM_AUDIENCES.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {deliveryMode !== 'ONLINE' && (
        <input
          type="text"
          required
          placeholder="Lokasi Offline (wajib untuk OFFLINE/BLENDED)"
          value={lokasiOffline}
          onChange={(e) => setLokasiOffline(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-mono text-[10px] text-zinc-500 mb-1">Jadwal Mulai</label>
          <input
            type="datetime-local"
            value={jadwalMulai}
            onChange={(e) => setJadwalMulai(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] text-zinc-500 mb-1">Jadwal Selesai</label>
          <input
            type="datetime-local"
            value={jadwalSelesai}
            onChange={(e) => setJadwalSelesai(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select
          value={kategori}
          onChange={(e) => setKategori(e.target.value as AcademyCategory)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        >
          {ACADEMY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={certType}
          onChange={(e) => setCertType(e.target.value as CertificateType)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        >
          {CERTIFICATE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {programKind === 'SERTIFIKASI_LSP' && (
        <div className="space-y-2">
          <select
            value={prereqId}
            onChange={(e) => setPrereqId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          >
            <option value="">-- Prasyarat Pelatihan (Opsional) --</option>
            {trainingOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.kodeSkema} — {t.namaSkema}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Kode Skema BNSP / LSP (opsional)"
            value={lspSchemeCode}
            onChange={(e) => setLspSchemeCode(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />
        </div>
      )}

      <input
        type="url"
        placeholder="URL Portal Umum Eksternal (opsional)"
        value={externalUrl}
        onChange={(e) => setExternalUrl(e.target.value)}
        className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
      />

      <div className="grid grid-cols-3 gap-2">
        <input
          type="text"
          required
          placeholder="Issuer"
          value={issuer}
          onChange={(e) => setIssuer(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
        <input
          type="number"
          min={0}
          placeholder="Biaya (Rp)"
          value={biaya}
          onChange={(e) => setBiaya(Number(e.target.value))}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
        <input
          type="number"
          min={5}
          placeholder="Durasi (mnt)"
          value={durasi}
          onChange={(e) => setDurasi(Number(e.target.value))}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <input
          type="number"
          min={1}
          max={100}
          placeholder="Passing Grade"
          value={passingGrade}
          onChange={(e) => setPassingGrade(Number(e.target.value))}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
        <input
          type="number"
          min={1}
          max={10}
          placeholder="Max Attempt"
          value={maxAttempts}
          onChange={(e) => setMaxAttempts(Number(e.target.value))}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
        <input
          type="number"
          min={1}
          max={120}
          placeholder="Berlaku (bln)"
          value={masaBerlakuBulan}
          onChange={(e) => setMasaBerlakuBulan(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
        />
      </div>

      <label className="flex items-center gap-2 text-xs text-zinc-700">
        <input
          type="checkbox"
          checked={isCountedForGraduation}
          onChange={(e) => setIsCountedForGraduation(e.target.checked)}
        />
        Dihitung sebagai syarat kelulusan mahasiswa (Four Future Assets)
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer disabled:opacity-50"
      >
        {submitting
          ? 'Menyimpan...'
          : editingSkemaId
            ? 'Simpan Perubahan Skema'
            : 'Simpan Skema'}
      </button>
    </form>
  );
}
