import { ArrowUpRight, Award, Download, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { downloadAuthenticatedFile } from '../../lib/api';
import type { FourAssetsSummary, MyCertificateItem } from '../../lib/studentApi';

export function StudentAcademyAssetsBanner({ fourAssets }: { fourAssets: FourAssetsSummary }) {
  return (
    <div className="bg-[#18181B] text-white rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-2">
        <span className="font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-white/10">
          ASSET 1 // GELAR AKADEMIK
        </span>
        <div className="font-display font-extrabold text-2xl">
          IPK {fourAssets.asset_1_academic_degree.ipk.toFixed(2)} •{' '}
          {fourAssets.asset_1_academic_degree.total_sks_lulus} SKS Lulus
        </div>
      </div>
      <div className="space-y-2">
        <span className="font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-[#DC171F]">
          ASSET 2 // SERTIFIKAT KOMPETENSI (SYARAT WISUDA)
        </span>
        <div className="font-display font-extrabold text-2xl">
          {fourAssets.asset_2_professional_credentials.earned_count} /{' '}
          {fourAssets.asset_2_professional_credentials.required_minimum} Sertifikat Aktif
        </div>
        <p className="text-xs text-zinc-300">
          {fourAssets.asset_2_professional_credentials.is_graduation_requirement_met
            ? 'Syarat sertifikat kelulusan sudah terpenuhi.'
            : 'Selesaikan pelatihan dan sertifikasi LSP untuk memenuhi syarat kelulusan.'}
        </p>
      </div>
    </div>
  );
}

export function StudentAcademyCertificatesSection({
  certificates,
}: {
  certificates: MyCertificateItem[];
}) {
  return (
    <div className="space-y-4 pt-4">
      <div className="flex items-center gap-2">
        <Award className="w-5 h-5 text-[#DC171F]" />
        <h2 className="font-display font-extrabold text-xl uppercase">Sertifikat Saya</h2>
      </div>

      {certificates.length === 0 ? (
        <p className="text-xs text-zinc-500 bg-[#F7F5F0] rounded-2xl p-4">
          Belum ada sertifikat pelatihan atau LSP yang diterbitkan.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certificates.map((c) => (
            <div
              key={c.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="font-mono text-xs font-bold">{c.nomorSertifikat}</span>
                </div>
                <div className="font-display font-bold text-sm">{c.skema.namaSkema}</div>
                <div className="font-mono text-[11px] text-zinc-500">
                  {c.certificateType} • Terbit {new Date(c.issuedAt).toLocaleDateString('id-ID')}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    void downloadAuthenticatedFile(
                      `/api/v1/certifications/${c.id}/pdf`,
                      `${c.nomorSertifikat}.pdf`
                    )
                  }
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold hover:bg-[#DC171F] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PDF</span>
                </button>
                <Link
                  to={`/verify/${c.verificationToken}`}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#F7F5F0] font-mono text-xs font-bold hover:bg-zinc-200"
                >
                  <span>Verify QR</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
