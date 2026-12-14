import type { MahasiswaDocType } from '@mystiepi/shared';
import { CheckCircle2, Clock, ExternalLink, FileUp, XCircle } from 'lucide-react';
import { useState } from 'react';
import {
  downloadAuthenticatedFile,
  publicApi,
  studentProfileApi,
  type MahasiswaDocumentDto,
  type StudentProfileDetailDto,
} from '../../../lib/api';

interface TabBerkasTerunggahProps {
  detail: StudentProfileDetailDto;
  onRefresh: () => Promise<void>;
}

const REQUIRED_DOCS: ReadonlyArray<{
  type: MahasiswaDocType;
  label: string;
  required: boolean;
}> = [
  { type: 'PAS_FOTO', label: 'Pas Foto Berwarna (3x4)', required: true },
  { type: 'SURAT_KEABSAHAN', label: 'Surat Pernyataan Keabsahan Dokumen', required: true },
  { type: 'KTP', label: 'KTP Asli / Identitas Kependudukan', required: true },
  {
    type: 'IJAZAH',
    label: 'Fotocopy Ijazah Pendidikan Terakhir Legalisir Cap Basah',
    required: true,
  },
  { type: 'TRANSKRIP_RPL', label: 'Transkrip Nilai / Dokumen Alih Kredit (RPL)', required: false },
];

export function TabBerkasTerunggah({ detail, onRefresh }: TabBerkasTerunggahProps) {
  const [uploadingType, setUploadingType] = useState<MahasiswaDocType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const docMap = new Map<MahasiswaDocType, MahasiswaDocumentDto>(
    detail.documents.map((d) => [d.jenisDokumen, d])
  );

  const handleUpload = async (jenis: MahasiswaDocType, file: File | undefined) => {
    if (!file) return;
    setUploadingType(jenis);
    setError(null);
    setMsg(null);
    try {
      const uploaded = await publicApi.uploadPmbDocument(file);
      await studentProfileApi.upsertDocument({
        jenis_dokumen: jenis,
        file_url: uploaded.data.file_url,
      });
      await onRefresh();
      setMsg(`Berkas ${jenis} berhasil diunggah dan menunggu verifikasi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah berkas');
    } finally {
      setUploadingType(null);
    }
  };

  return (
    <section className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="pb-3 border-b border-zinc-200">
        <h3 className="font-display font-extrabold text-sm text-[#18181B]">
          Berkas Persyaratan Terunggah
        </h3>
        <p className="text-xs text-zinc-500 mt-0.5">
          Dokumen hasil registrasi PMB tersinkronisasi otomatis. Anda dapat memperbarui dokumen jika
          diperlukan revisi.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
          {msg}
        </div>
      )}

      <div className="divide-y divide-zinc-100">
        {REQUIRED_DOCS.map((item) => {
          const doc = docMap.get(item.type);
          const isUploading = uploadingType === item.type;
          return (
            <div
              key={item.type}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#18181B]">
                  {item.label}
                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {doc ? (
                    <>
                      {doc.status === 'verified' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Terverifikasi
                        </span>
                      ) : doc.status === 'revision_needed' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-mono text-[10px] font-bold">
                          <XCircle className="w-3 h-3" /> Perlu Revisi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono text-[10px] font-bold">
                          <Clock className="w-3 h-3" /> Menunggu Verifikasi
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void downloadAuthenticatedFile(doc.fileUrl, `${item.type.toLowerCase()}.pdf`)
                        }
                        className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#DC171F] hover:underline cursor-pointer"
                      >
                        Lihat Berkas <ExternalLink className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <span className="font-mono text-[10px] text-zinc-400">Belum diunggah</span>
                  )}
                </div>
                {doc?.catatan && (
                  <div
                    className={`text-[11px] mt-1 ${
                      doc.status === 'revision_needed'
                        ? 'text-red-700 font-medium'
                        : 'text-zinc-600'
                    }`}
                  >
                    Catatan Verifikator: {doc.catatan}
                  </div>
                )}
              </div>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 text-[11px] font-bold text-[#18181B] cursor-pointer shrink-0 self-start sm:self-center">
                <FileUp className="w-3.5 h-3.5 text-[#DC171F]" />
                {isUploading ? 'Mengunggah...' : doc ? 'Perbarui' : 'Unggah'}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  disabled={isUploading}
                  onChange={(e) => handleUpload(item.type, e.target.files?.[0])}
                />
              </label>
            </div>
          );
        })}
      </div>
    </section>
  );
}
