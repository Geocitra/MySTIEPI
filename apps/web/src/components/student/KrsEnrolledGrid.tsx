import { ArrowRight, BookOpen, CheckCircle2, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { KrsEnrollmentItem, KrsWorkspaceMeta } from '../../lib/studentApi';
import {
  formatDeliveryMode,
  formatJenisPengambilan,
  formatTransactionStatus,
} from '../../lib/uiLabels';

interface KrsEnrolledGridProps {
  myKrs: KrsEnrollmentItem[];
  loading: boolean;
  workspace: KrsWorkspaceMeta | null;
  activatingId: string | null;
  droppingId: string | null;
  confirmDropId: string | null;
  setConfirmDropId: (id: string | null) => void;
  onActivateTuton: (enrollmentId: string, kelasId: string) => void;
  onDropDraft: (enrollmentId: string) => void;
}

export function KrsEnrolledGrid({
  myKrs,
  loading,
  workspace,
  activatingId,
  droppingId,
  confirmDropId,
  setConfirmDropId,
  onActivateTuton,
  onDropDraft,
}: KrsEnrolledGridProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-[#DC171F]" />
        <h2 className="font-display font-extrabold text-lg uppercase">Kelas Aktif di KRS Saya</h2>
      </div>

      {loading ? (
        <div className="p-6 rounded-2xl bg-[#F7F5F0] text-xs text-zinc-500">Memuat KRS...</div>
      ) : myKrs.length === 0 ? (
        <div className="p-6 rounded-2xl bg-[#F7F5F0] border border-zinc-200 text-sm text-zinc-600">
          Belum ada kelas yang diambil di KRS. Pilih kelas dari katalog di bawah.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myKrs.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F5F0] text-[#18181B]">
                    {item.kelas.mataKuliah.kodeMk} • Kelas {item.kelas.namaKelas}
                  </span>
                  <span
                    className={`font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                      item.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : item.status === 'dropped'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.status === 'approved'
                      ? 'Disetujui'
                      : item.status === 'dropped'
                        ? 'Dibatalkan'
                        : 'Menunggu PA'}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-[#18181B]">
                  {item.kelas.mataKuliah.namaMk}
                </h3>
                <p className="text-xs text-zinc-600">
                  {item.kelas.mataKuliah.kodeMk} • {item.kelas.mataKuliah.sks} SKS • Dosen:{' '}
                  {item.kelas.dosen.user.namaLengkap}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.jenisPengambilan && (
                    <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                      {formatJenisPengambilan(item.jenisPengambilan)}
                    </span>
                  )}
                  {item.kelas.mataKuliah.kodeWaktuUjian && (
                    <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      Waktu Ujian {item.kelas.mataKuliah.kodeWaktuUjian}
                    </span>
                  )}
                  {item.registrationTx && (
                    <span className="font-mono text-[10px] text-zinc-500">
                      Tagihan: {item.registrationTx.orderId} (
                      {formatTransactionStatus(item.registrationTx.status)})
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-mono text-zinc-500">
                  {item.kelas.hari ? `${item.kelas.hari}` : 'Jadwal Fleksibel'}{' '}
                  {item.kelas.jamMulai && item.kelas.jamSelesai
                    ? `(${item.kelas.jamMulai}–${item.kelas.jamSelesai})`
                    : ''}{' '}
                  • {formatDeliveryMode(item.kelas.metodePembelajaran)} •{' '}
                  {item.kelas.lokasi || 'LMS MySTIEPI'}
                </p>
                {item.riwayat_nilai_mk && item.riwayat_nilai_mk.status !== 'BELUM_DITEMPUH' && (
                  <span
                    className={`inline-block font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      item.riwayat_nilai_mk.status === 'SUDAH_LULUS'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {item.riwayat_nilai_mk.status === 'SUDAH_LULUS'
                      ? `Sudah Lulus (Nilai ${item.riwayat_nilai_mk.nilai_huruf ?? '-'})`
                      : `Mengulang (Nilai ${item.riwayat_nilai_mk.nilai_huruf ?? '-'})`}
                  </span>
                )}
              </div>

              {item.status === 'approved' ? (
                item.tutonActivatedAt ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold uppercase border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Tuton Aktif
                    </span>
                    <Link
                      to={`/elearning/kelas/${item.kelas.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800"
                    >
                      <span>Masuk Kelas LMS</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                      Wajib aktivasi Tutorial Online (Tuton) terlebih dahulu sebelum mengakses
                      materi, sesi, dan tugas kelas.
                    </p>
                    <button
                      type="button"
                      disabled={activatingId === item.id}
                      onClick={() => onActivateTuton(item.id, item.kelas.id)}
                      className="w-full px-4 py-2.5 rounded-full bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                    >
                      {activatingId === item.id
                        ? 'Mengaktivasi Tuton...'
                        : 'Aktivasi Tuton & Masuk Kelas'}
                    </button>
                  </div>
                )
              ) : item.status === 'draft' ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-amber-700">
                    Menunggu Pembayaran Billing / PA
                  </span>
                  {workspace?.preferences.skema_layanan !== 'REGULER_NON_PAKET' &&
                  item.jenisPengambilan === 'PAKET' ? (
                    <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-600">
                      Paket SIPAS (Terkunci)
                    </span>
                  ) : confirmDropId === item.id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={droppingId === item.id}
                        onClick={() => onDropDraft(item.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#DC171F] hover:bg-red-700 text-white font-mono text-[10px] font-bold uppercase disabled:opacity-50 cursor-pointer"
                      >
                        {droppingId === item.id ? 'Membatalkan...' : 'Ya, Batalkan'}
                      </button>
                      <button
                        type="button"
                        disabled={droppingId === item.id}
                        onClick={() => setConfirmDropId(null)}
                        className="px-2.5 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-mono text-[10px] font-bold uppercase disabled:opacity-50 cursor-pointer"
                      >
                        Batal
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={droppingId === item.id}
                      onClick={() => setConfirmDropId(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-mono text-[10px] font-bold uppercase disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Batalkan Draft
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-xs font-mono text-zinc-500">Dibatalkan</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
