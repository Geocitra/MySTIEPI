import { FileCheck2 } from 'lucide-react';
import { InfoTooltip } from '../ui/InfoTooltip';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import type { MyCertificateItem, MyEnrollmentItem } from '../../lib/studentApi';
import {
  formatAcademyCategory,
  formatAssessorStatus,
  formatDeliveryMode,
} from '../../lib/uiLabels';

interface StudentAcademyEnrollmentsSectionProps {
  enrollments: MyEnrollmentItem[];
  certBySkemaMap: Map<string, MyCertificateItem>;
  nowMs: number;
  busySkemaId: string | null;
  praPortfolio: Record<string, string>;
  setPraPortfolio: Dispatch<SetStateAction<Record<string, string>>>;
  praNotes: Record<string, string>;
  setPraNotes: Dispatch<SetStateAction<Record<string, string>>>;
  onPayEnrollment: (enr: MyEnrollmentItem) => void;
  onSubmitPraAsesmen: (e: FormEvent, enrollmentId: string) => void;
}

export function StudentAcademyEnrollmentsSection({
  enrollments,
  certBySkemaMap,
  nowMs,
  busySkemaId,
  praPortfolio,
  setPraPortfolio,
  praNotes,
  setPraNotes,
  onPayEnrollment,
  onSubmitPraAsesmen,
}: StudentAcademyEnrollmentsSectionProps) {
  return (
    <div className="space-y-4 pt-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-[#DC171F]" />
          <h2 className="font-display font-extrabold text-xl uppercase">
            Program Terdaftar Saya ({enrollments.length})
          </h2>
        </div>
      </div>
      {enrollments.length === 0 ? (
        <p className="text-xs text-zinc-500 bg-[#F7F5F0] rounded-2xl p-4">
          Belum ada program terdaftar pada filter ini.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {enrollments.map((enr) => {
            const isClosed = Boolean(
              enr.skema.jadwalSelesai && new Date(enr.skema.jadwalSelesai).getTime() < nowMs
            );
            const issuedCert = certBySkemaMap.get(enr.skemaId);
            const isPaidProgram = Number(enr.skema.biaya) > 0;
            return (
              <div
                key={enr.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#F7F5F0]">
                    {enr.skema.kodeSkema} • {formatAcademyCategory(enr.skema.programKind)} •{' '}
                    {formatDeliveryMode(enr.skema.deliveryMode)}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {issuedCert && (
                      <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-red-100 text-[#DC171F]">
                        SERTIFIKAT TERBIT
                      </span>
                    )}
                    {isClosed && (
                      <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-700">
                        JADWAL TUTUP
                      </span>
                    )}
                    <span
                      className={`font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        enr.status === 'active'
                          ? 'bg-emerald-100 text-emerald-700'
                          : enr.status === 'pending_payment'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {enr.status === 'active'
                        ? isPaidProgram
                          ? 'LUNAS • AKTIF'
                          : 'AKTIF (GRATIS)'
                        : enr.status === 'pending_payment'
                          ? 'MENUNGGU PEMBAYARAN'
                          : 'DIBATALKAN'}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="font-display font-bold text-sm">{enr.skema.namaSkema}</div>
                  <div className="text-[11px] text-zinc-500 mt-1 space-y-0.5">
                    <div>
                      Daftar: {new Date(enr.createdAt).toLocaleDateString('id-ID')} • Biaya:{' '}
                      {isPaidProgram
                        ? `Rp ${Number(enr.skema.biaya).toLocaleString('id-ID')}`
                        : 'GRATIS'}
                    </div>
                    {(enr.skema.jadwalMulai || enr.skema.jadwalSelesai) && (
                      <div>
                        Jadwal:{' '}
                        {enr.skema.jadwalMulai
                          ? new Date(enr.skema.jadwalMulai).toLocaleString('id-ID')
                          : 'Fleksibel'}{' '}
                        –{' '}
                        {enr.skema.jadwalSelesai
                          ? new Date(enr.skema.jadwalSelesai).toLocaleString('id-ID')
                          : 'Terbuka'}
                      </div>
                    )}
                    {enr.skema.lokasiOffline && <div>Lokasi: {enr.skema.lokasiOffline}</div>}
                  </div>
                </div>

                {enr.status === 'pending_payment' && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-amber-800">
                      <div>Selesaikan pembayaran tagihan untuk mengaktifkan program ini.</div>
                      {enr.transaction && (
                        <div className="font-mono text-[10px] font-bold mt-0.5">
                          Order ID: {enr.transaction.orderId}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onPayEnrollment(enr)}
                      className="px-3.5 py-1.5 rounded-full bg-amber-800 text-white font-mono text-[10px] font-bold uppercase hover:bg-amber-900 shrink-0 cursor-pointer"
                    >
                      Bayar Sekarang
                    </button>
                  </div>
                )}

                {enr.trainingAttendance && (
                  <div className="p-2.5 rounded-xl bg-[#F7F5F0] font-mono text-[11px] text-zinc-700 space-y-0.5">
                    <div>
                      Kehadiran Pelatihan:{' '}
                      <strong className="uppercase text-[#DC171F]">
                        {enr.trainingAttendance.status}
                      </strong>
                    </div>
                    {enr.trainingAttendance.notes && (
                      <div className="text-[10px] text-zinc-500">
                        Catatan: {enr.trainingAttendance.notes}
                      </div>
                    )}
                  </div>
                )}

                {enr.status === 'active' && enr.skema.exams && enr.skema.exams.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                      Evaluasi / Uji Kompetensi ({enr.skema.exams.length})
                    </div>
                    {enr.skema.exams.map((ex) => {
                      const exStart = new Date(ex.windowStart).getTime();
                      const exEnd = new Date(ex.windowEnd).getTime();
                      const exOpen = nowMs >= exStart && nowMs <= exEnd;
                      return (
                        <div
                          key={ex.id}
                          className="p-2.5 rounded-xl border border-zinc-200 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-zinc-900">{ex.judul}</div>
                            <div className="text-[10px] text-zinc-500 font-mono">
                              {ex.jenis} • {ex.durasiMenit} mnt •{' '}
                              {nowMs < exStart
                                ? `Buka ${new Date(ex.windowStart).toLocaleString('id-ID')}`
                                : `Tutup ${new Date(ex.windowEnd).toLocaleString('id-ID')}`}
                            </div>
                          </div>
                          {exOpen ? (
                            <Link
                              to={`/ujian/${ex.id}`}
                              className="px-3 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase shrink-0"
                            >
                              Mulai Ujian
                            </Link>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-500 font-mono text-[10px] font-bold uppercase shrink-0">
                              {nowMs < exStart ? 'Belum Dibuka' : 'Sudah Tutup'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {issuedCert && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-emerald-800">
                      Sertifikat: {issuedCert.nomorSertifikat}
                    </span>
                    <Link
                      to={`/verify/${issuedCert.verificationToken}`}
                      className="font-mono text-[10px] font-bold text-[#DC171F] hover:underline"
                    >
                      Verify QR →
                    </Link>
                  </div>
                )}

                {enr.skema.programKind === 'SERTIFIKASI_LSP' && enr.status === 'active' && (
                  <div className="p-3 rounded-xl bg-[#F7F5F0] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-zinc-600">
                        <span>Pra-Asesmen APL-01/02</span>
                        <InfoTooltip
                          title="Pra-Asesmen LSP"
                          description="Unggah tautan portofolio (Google Drive/PDF) dan catatan asesmen mandiri sebagai syarat verifikasi asesor sebelum mengikuti uji kompetensi."
                        />
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                        {formatAssessorStatus(enr.praAsesmenStatus)}
                      </span>
                    </div>
                    {enr.praAsesmenNote && (
                      <div className="text-[11px] text-zinc-700">
                        Catatan Asesor: {enr.praAsesmenNote}
                      </div>
                    )}
                    {(enr.praAsesmenStatus === 'NOT_SUBMITTED' ||
                      enr.praAsesmenStatus === 'REVISION_NEEDED') && (
                      <form
                        onSubmit={(e) => onSubmitPraAsesmen(e, enr.id)}
                        className="space-y-2 pt-1"
                      >
                        <input
                          type="url"
                          required
                          placeholder="URL Portofolio / Dokumen APL-02..."
                          value={praPortfolio[enr.id] ?? enr.portfolioUrl ?? ''}
                          onChange={(e) =>
                            setPraPortfolio((p) => ({ ...p, [enr.id]: e.target.value }))
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300"
                        />
                        <textarea
                          required
                          rows={2}
                          placeholder="Catatan asesmen mandiri (min. 10 karakter)..."
                          value={praNotes[enr.id] ?? enr.selfAssessmentNotes ?? ''}
                          onChange={(e) => setPraNotes((p) => ({ ...p, [enr.id]: e.target.value }))}
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300"
                        />
                        <button
                          type="submit"
                          disabled={busySkemaId === enr.id}
                          className="px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50"
                        >
                          {busySkemaId === enr.id ? 'Mengajukan...' : 'Ajukan Pra-Asesmen'}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
