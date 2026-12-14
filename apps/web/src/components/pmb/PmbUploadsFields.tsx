import { FileUp } from 'lucide-react';

interface PmbUploadsFieldsProps {
  isRpl: boolean;
  onChangeIsRpl: (checked: boolean) => void;
  asalPt: string;
  onChangeAsalPt: (value: string) => void;
  transkripRplUrl: string;
  ijazahUrl: string;
  pasFotoUrl: string;
  berkasUrl: string;
  uploading: boolean;
  onUploadBerkas: (file: File | undefined, target?: 'ktp' | 'ijazah' | 'foto' | 'rpl') => void;
}

export function PmbUploadsFields({
  isRpl,
  asalPt,
  onChangeAsalPt,
  transkripRplUrl,
  ijazahUrl,
  pasFotoUrl,
  berkasUrl,
  uploading,
  onUploadBerkas,
}: Omit<PmbUploadsFieldsProps, 'onChangeIsRpl'>) {
  return (
    <>
      {isRpl && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={asalPt}
            onChange={(e) => onChangeAsalPt(e.target.value)}
            placeholder="Perguruan Tinggi Asal (untuk RPL)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-sm"
          />
          <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-dashed border-zinc-300 cursor-pointer text-xs">
            <FileUp className="w-4 h-4 text-[#DC171F]" />
            <span>{transkripRplUrl ? 'Transkrip RPL terunggah' : 'Upload Transkrip RPL (PDF)'}</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => onUploadBerkas(e.target.files?.[0], 'rpl')}
            />
          </label>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-dashed border-zinc-300 cursor-pointer hover:bg-zinc-50 text-xs">
          <FileUp className="w-4 h-4 text-[#DC171F]" />
          <span>{ijazahUrl ? 'Ijazah/SKL terunggah' : 'Upload Ijazah / SKL (PDF/JPG)'}</span>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => onUploadBerkas(e.target.files?.[0], 'ijazah')}
          />
        </label>
        <label className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-dashed border-zinc-300 cursor-pointer hover:bg-zinc-50 text-xs">
          <FileUp className="w-4 h-4 text-[#DC171F]" />
          <span>{pasFotoUrl ? 'Pas Foto terunggah' : 'Upload Pas Foto (JPG/PNG)'}</span>
          <input
            type="file"
            accept=".jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => onUploadBerkas(e.target.files?.[0], 'foto')}
          />
        </label>
      </div>

      <div>
        <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
          Upload Scan KTP / Identitas (PDF/JPG/PNG, Opsional)
        </label>
        <label className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-dashed border-zinc-300 cursor-pointer hover:bg-zinc-50 text-xs">
          <FileUp className="w-4 h-4 text-[#DC171F]" />
          <span>
            {uploading
              ? 'Mengunggah & memvalidasi berkas...'
              : berkasUrl
                ? `Berkas terunggah (${berkasUrl})`
                : 'Pilih file PDF / gambar untuk diunggah'}
          </span>
          <input
            type="file"
            accept=".pdf,image/png,image/jpeg"
            className="hidden"
            onChange={(e) => onUploadBerkas(e.target.files?.[0])}
          />
        </label>
      </div>
    </>
  );
}
