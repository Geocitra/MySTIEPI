import { ConvertPmbToMahasiswaSchema, ReviewPmbApplicantSchema } from '@mystiepi/shared';
import { useState } from 'react';
import { adminApi, type PmbApplicantAdminItem, type TahunAkademikItem } from '../../lib/adminApi';
import { downloadAuthenticatedFile } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import { AdminPaginationBar } from './AdminPaginationBar';
import { AdminPmbCbtSection } from './AdminPmbCbtSection';

interface AdminPmbTabProps {
  tahuns: TahunAkademikItem[];
  applicants: PmbApplicantAdminItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminPmbTab({
  tahuns,
  applicants,
  onRefresh,
  onError,
  onNotice,
}: AdminPmbTabProps) {
  const [pmbSubTab, setPmbSubTab] = useState<'applicants' | 'cbt'>('applicants');
  const [page, setPage] = useState(1);
  const [convertNim, setConvertNim] = useState<Record<string, string>>({});
  const [convertPass, setConvertPass] = useState<Record<string, string>>({});
  const [convertProdi, setConvertProdi] = useState<Record<string, string>>({});
  const [nimBreakdownByApplicant, setNimBreakdownByApplicant] = useState<Record<string, string>>({});
  const [pmbNote, setPmbNote] = useState<Record<string, string>>({});

  async function handleGenerateNim(applicant: PmbApplicantAdminItem) {
    const prodiId = convertProdi[applicant.id] ?? applicant.prodiPilihan1?.id;
    if (!prodiId) return;
    try {
      const res = await adminApi.previewAcademicCode({
        type: 'nim',
        prodi_id: prodiId,
        angkatan: new Date().getFullYear(),
      });
      setConvertNim((p) => ({ ...p, [applicant.id]: res.data.code }));
      setNimBreakdownByApplicant((p) => ({ ...p, [applicant.id]: res.data.breakdown }));
    } catch {
      setNimBreakdownByApplicant((p) => ({ ...p, [applicant.id]: '' }));
    }
  }

  const handleReviewPmb = async (
    id: string,
    status: 'verified' | 'revision_needed' | 'selection_test' | 'passed' | 'rejected'
  ) => {
    const parsed = validateWithSchema(ReviewPmbApplicantSchema, {
      status,
      ...(pmbNote[id]?.trim() ? { catatan_seleksi: pmbNote[id].trim() } : {}),
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.reviewPmbApplicant(id, parsed.data);
      onNotice(`Status pendaftar PMB diubah menjadi ${status}.`);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mereview PMB');
    }
  };

  const handleConvertPmb = async (id: string) => {
    const parsed = validateWithSchema(ConvertPmbToMahasiswaSchema, {
      nim: convertNim[id] ?? '',
      angkatan: new Date().getFullYear(),
      password: convertPass[id] ?? 'Stiepi2026!',
      ...(convertProdi[id] ? { prodi_diterima_id: convertProdi[id] } : {}),
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.convertPmbToMahasiswa(id, parsed.data);
      onNotice('Pendaftar berhasil dikonversi menjadi Mahasiswa aktif dengan NIM.');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal konversi PMB ke Mahasiswa');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPmbSubTab('applicants')}
          className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            pmbSubTab === 'applicants'
              ? 'bg-[#18181B] text-white'
              : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          Antrean Pendaftar &amp; Konversi NIM ({applicants.length})
        </button>
        <button
          type="button"
          onClick={() => setPmbSubTab('cbt')}
          className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            pmbSubTab === 'cbt'
              ? 'bg-[#18181B] text-white'
              : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          Gelombang &amp; Pengaturan CBT
        </button>
      </div>

      {pmbSubTab === 'cbt' ? (
        <AdminPmbCbtSection tahuns={tahuns} onError={onError} onNotice={onNotice} />
      ) : applicants.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-3">
          <div className="font-display font-bold text-base uppercase text-[#18181B]">
            Belum Ada Pendaftar PMB Masuk
          </div>
          <p className="text-xs text-zinc-600 max-w-md mx-auto">
            Pastikan Gelombang PMB sudah aktif dan dipublikasikan agar calon mahasiswa dapat
            mendaftar melalui halaman PMB publik.
          </p>
          <button
            type="button"
            onClick={() => setPmbSubTab('cbt')}
            className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
          >
            Kelola Gelombang &amp; CBT →
          </button>
        </div>
      ) : (
        <div className="space-y-3">
        {applicants.slice((page - 1) * 10, page * 10).map((a) => (
          <div
            key={a.id}
            className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-[#DC171F]">{a.noPendaftaran}</span>
                {a.isRpl && (
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-mono text-[10px] font-bold">
                    RPL
                  </span>
                )}
              </div>
              <div className="font-display font-bold text-base">{a.namaLengkap}</div>
              <div className="text-zinc-500">
                {a.email} • {a.prodiPilihan1?.namaProdi ?? '-'}
                {a.prodiPilihan2 ? ` / Alt: ${a.prodiPilihan2.namaProdi}` : ''} • Status:{' '}
                <strong className="uppercase">{a.status}</strong>
                {a.cbtScore !== null && a.cbtScore !== undefined ? ` • CBT: ${a.cbtScore}` : ''}
              </div>
              <div className="flex flex-wrap gap-2 mt-1 font-mono text-[10px]">
                {a.ktpUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthenticatedFile(a.ktpUrl!, `${a.noPendaftaran}-ktp.pdf`)
                    }
                    className="px-2.5 py-0.5 rounded bg-[#F7F5F0] border border-zinc-300 text-[#DC171F] font-bold hover:underline cursor-pointer"
                  >
                    Unduh KTP
                  </button>
                )}
                {a.ijazahUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthenticatedFile(a.ijazahUrl!, `${a.noPendaftaran}-ijazah.pdf`)
                    }
                    className="px-2.5 py-0.5 rounded bg-[#F7F5F0] border border-zinc-300 text-[#DC171F] font-bold hover:underline cursor-pointer"
                  >
                    Unduh Ijazah
                  </button>
                )}
                {a.pasFotoUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthenticatedFile(a.pasFotoUrl!, `${a.noPendaftaran}-foto.jpg`)
                    }
                    className="px-2.5 py-0.5 rounded bg-[#F7F5F0] border border-zinc-300 text-[#DC171F] font-bold hover:underline cursor-pointer"
                  >
                    Unduh Foto
                  </button>
                )}
                {a.transkripRplUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthenticatedFile(
                        a.transkripRplUrl!,
                        `${a.noPendaftaran}-transkrip-rpl.pdf`
                      )
                    }
                    className="px-2.5 py-0.5 rounded bg-[#F7F5F0] border border-zinc-300 text-[#DC171F] font-bold hover:underline cursor-pointer"
                  >
                    Unduh Transkrip RPL
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {['verified', 'pending_payment', 'selection_test', 'revision_needed'].includes(
                a.status
              ) && (
                <>
                  <input
                    type="text"
                    placeholder="Catatan seleksi / revisi..."
                    value={pmbNote[a.id] ?? ''}
                    onChange={(e) => setPmbNote((p) => ({ ...p, [a.id]: e.target.value }))}
                    className="px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReviewPmb(a.id, 'revision_needed')}
                    className="px-3 py-2 rounded-full bg-amber-600 text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    Minta Revisi
                  </button>
                  {a.period?.requiresCbt && a.status === 'verified' && (
                    <button
                      type="button"
                      onClick={() => void handleReviewPmb(a.id, 'selection_test')}
                      className="px-3 py-2 rounded-full bg-[#DC171F] text-white font-mono font-bold uppercase cursor-pointer"
                    >
                      Jadwalkan CBT
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleReviewPmb(a.id, 'passed')}
                    className="px-3.5 py-2 rounded-full bg-emerald-700 text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    Luluskan
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewPmb(a.id, 'rejected')}
                    className="px-3.5 py-2 rounded-full bg-red-600 text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    Tolak
                  </button>
                </>
              )}
              {(a.status === 'passed' || a.status === 're_registered') && (
                <>
                  {a.prodiPilihan2 && a.prodiPilihan1 && (
                    <select
                      value={convertProdi[a.id] ?? a.prodiPilihan1.id}
                      onChange={(e) =>
                        setConvertProdi((p) => ({ ...p, [a.id]: e.target.value }))
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                    >
                      <option value={a.prodiPilihan1.id}>
                        Pil. 1: {a.prodiPilihan1.namaProdi}
                      </option>
                      <option value={a.prodiPilihan2.id}>
                        Pil. 2: {a.prodiPilihan2.namaProdi}
                      </option>
                    </select>
                  )}
                  <input
                    type="text"
                    placeholder="NIM baru (atau AUTO)"
                    value={convertNim[a.id] ?? ''}
                    onChange={(e) => setConvertNim((p) => ({ ...p, [a.id]: e.target.value }))}
                    className="w-36 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                  />
                  <button
                    type="button"
                    onClick={() => void handleGenerateNim(a)}
                    className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-zinc-700 font-mono font-bold uppercase cursor-pointer hover:bg-zinc-100"
                  >
                    Generate NIM
                  </button>
                  <input
                    type="text"
                    placeholder="Password awal"
                    value={convertPass[a.id] ?? 'Stiepi2026!'}
                    onChange={(e) => setConvertPass((p) => ({ ...p, [a.id]: e.target.value }))}
                    className="w-32 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                  />
                  <button
                    type="button"
                    onClick={() => void handleConvertPmb(a.id)}
                    className="px-3.5 py-2 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    Konversi NIM
                  </button>
                  {nimBreakdownByApplicant[a.id] && (
                    <span className="w-full text-[10px] font-mono text-zinc-500">
                      {nimBreakdownByApplicant[a.id]}
                    </span>
                  )}
                </>
              )}
            </div>
            {a.status === 'converted' && (
              <a
                href="/dashboard/admin/akademik?tab=users"
                className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-bold uppercase hover:bg-emerald-100 shrink-0"
              >
                Lanjut: Tetapkan Dosen PA →
              </a>
            )}
          </div>
        ))}
        <AdminPaginationBar
          page={page}
          pageSize={10}
          totalItems={applicants.length}
          onPageChange={setPage}
        />
        </div>
      )}
    </div>
  );
}
