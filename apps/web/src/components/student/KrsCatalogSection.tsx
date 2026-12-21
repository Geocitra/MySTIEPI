import { CheckCircle2, PlusCircle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { KelasKuliahItem, KrsEnrollmentItem } from '../../lib/studentApi';
import { formatDeliveryMode, formatKrsStatus } from '../../lib/uiLabels';
import { PortalPaginationBar } from '../ui/PortalPaginationBar';

interface KrsCatalogSectionProps {
  kelasList: KelasKuliahItem[];
  enrolledMap: Map<string, KrsEnrollmentItem>;
  activeExamSlots: Set<string>;
  enrollingId: string | null;
  onEnroll: (kelas: KelasKuliahItem) => void;
}

export function KrsCatalogSection({
  kelasList,
  enrolledMap,
  activeExamSlots,
  enrollingId,
  onEnroll,
}: KrsCatalogSectionProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filteredKelas = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return kelasList;
    return kelasList.filter(
      (k) =>
        k.mataKuliah.kodeMk.toLowerCase().includes(q) ||
        k.mataKuliah.namaMk.toLowerCase().includes(q) ||
        k.dosen.user.namaLengkap.toLowerCase().includes(q)
    );
  }, [kelasList, search]);

  const pagedKelas = filteredKelas.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-extrabold text-lg uppercase">
          Katalog Kelas Dibuka ({filteredKelas.length})
        </h2>
        {kelasList.length > 0 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kode MK, nama, atau dosen..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-white border border-zinc-300 text-xs w-60"
            />
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pagedKelas.map((k) => {
          const existing = enrolledMap.get(k.id);
          const examSlot = k.mataKuliah.kodeWaktuUjian?.trim().toUpperCase();
          const isExamSlotClashing =
            Boolean(examSlot) &&
            (!existing || existing.status === 'dropped') &&
            activeExamSlots.has(examSlot!);
          return (
            <div
              key={k.id}
              className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] font-bold text-[#DC171F]">
                    {k.mataKuliah.kodeMk} • Kelas {k.namaKelas} • {k.tahunAkademik.nama}
                  </span>
                  {k.mataKuliah.prodi && (
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-zinc-200 text-zinc-700">
                      {k.mataKuliah.prodi.namaProdi}
                    </span>
                  )}
                  {examSlot && (
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isExamSlotClashing
                          ? 'bg-red-100 text-red-700 border border-red-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {isExamSlotClashing ? `Bentrok Ujian ${examSlot}` : `Ujian ${examSlot}`}
                    </span>
                  )}
                  {k.riwayat_nilai_mk && k.riwayat_nilai_mk.status !== 'BELUM_DITEMPUH' && (
                    <span
                      className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        k.riwayat_nilai_mk.status === 'SUDAH_LULUS'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {k.riwayat_nilai_mk.status === 'SUDAH_LULUS'
                        ? `Sudah Lulus (${k.riwayat_nilai_mk.nilai_huruf ?? '-'})`
                        : `Mengulang (${k.riwayat_nilai_mk.nilai_huruf ?? '-'})`}
                    </span>
                  )}
                </div>
                <div className="font-display font-bold text-base text-[#18181B]">
                  {k.mataKuliah.namaMk} ({k.mataKuliah.sks} SKS)
                </div>
                <div className="text-xs text-zinc-600">
                  Dosen: {k.dosen.user.namaLengkap} • Terisi {k._count?.enrollments ?? 0}/{k.kuota}
                </div>
                <div className="text-[11px] font-mono text-zinc-500">
                  {k.hari ? `${k.hari}` : 'Jadwal Fleksibel'}{' '}
                  {k.jamMulai && k.jamSelesai ? `(${k.jamMulai}–${k.jamSelesai})` : ''} •{' '}
                  {formatDeliveryMode(k.metodePembelajaran)} • {k.lokasi || 'LMS MySTIEPI'}
                </div>
              </div>

              {existing && existing.status !== 'dropped' ? (
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-700 shrink-0">
                  <CheckCircle2 className="w-4 h-4" /> {formatKrsStatus(existing.status)}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={enrollingId === k.id || isExamSlotClashing}
                  onClick={() => onEnroll(k)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>
                    {isExamSlotClashing
                      ? 'Bentrok Ujian'
                      : enrollingId === k.id
                        ? 'Proses...'
                        : 'Ambil KRS'}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>
      <PortalPaginationBar
        page={page}
        pageSize={pageSize}
        totalItems={filteredKelas.length}
        onPageChange={setPage}
      />
    </div>
  );
}
