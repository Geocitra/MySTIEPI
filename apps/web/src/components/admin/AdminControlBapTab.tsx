import {
  CreateAnnouncementSchema,
  ReopenNilaiSchema,
  USER_ROLES,
  type UserRole,
} from '@mystiepi/shared';
import { Bell, CalendarClock, ClipboardCheck, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  adminApi,
  type AdminBapRecapItem,
  type AdminRescheduledSesiItem,
} from '../../lib/adminApi';
import type { ClassEnrollmentItem } from '../../lib/lecturerApi';
import type { AnnouncementItem, KelasKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminControlBapTabProps {
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminControlBapTab({ onError, onNotice }: AdminControlBapTabProps) {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [bapRecap, setBapRecap] = useState<AdminBapRecapItem[]>([]);
  const [rescheduledList, setRescheduledList] = useState<AdminRescheduledSesiItem[]>([]);
  const [kelasList, setKelasList] = useState<KelasKuliahItem[]>([]);
  const [selectedKelasId, setSelectedKelasId] = useState('');
  const [enrollments, setEnrollments] = useState<ClassEnrollmentItem[]>([]);

  // Pengumuman global form
  const [annJudul, setAnnJudul] = useState('');
  const [annKonten, setAnnKonten] = useState('');
  const [annTargetRole, setAnnTargetRole] = useState<'all' | UserRole>('all');

  // Reopen nilai form
  const [reopenReason, setReopenReason] = useState<Record<string, string>>({});

  const loadInitial = useCallback(async () => {
    try {
      const [aRes, bRes, kRes, rRes] = await Promise.all([
        adminApi.listAnnouncements(),
        adminApi.getAdminBapRecap(),
        adminApi.listKelas(),
        adminApi.listAdminRescheduledSessions(),
      ]);
      setAnnouncements(aRes.data);
      setBapRecap(bRes.data);
      setKelasList(kRes.data);
      setRescheduledList(rRes.data);
      if (kRes.data.length > 0 && !selectedKelasId) {
        setSelectedKelasId(kRes.data[0].id);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat data kontrol akademik');
    }
  }, [selectedKelasId, onError]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!selectedKelasId) {
      setEnrollments([]);
      return;
    }
    void adminApi
      .listEnrollmentsByKelas(selectedKelasId)
      .then((res) => setEnrollments(res.data))
      .catch((err) => {
        setEnrollments([]);
        onError(err instanceof Error ? err.message : 'Gagal memuat daftar peserta kelas');
      });
  }, [selectedKelasId]);

  const handlePublishAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateAnnouncementSchema, {
      judul: annJudul,
      konten: annKonten,
      target_role: annTargetRole,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await adminApi.createAnnouncement(parsed.data);
      setAnnJudul('');
      setAnnKonten('');
      onNotice('Pengumuman kampus global berhasil dipublikasikan.');
      await loadInitial();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mempublikasikan pengumuman');
    }
  };

  const handleReopenNilai = async (nilaiId: string) => {
    const reason = reopenReason[nilaiId] ?? '';
    const parsed = validateWithSchema(ReopenNilaiSchema, { reason });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await adminApi.reopenNilai(nilaiId, parsed.data);
      onNotice('Nilai terfinalisasi berhasil dibuka kembali (reopen) untuk revisi dosen.');
      setReopenReason((prev) => ({ ...prev, [nilaiId]: '' }));
      const res = await adminApi.listEnrollmentsByKelas(selectedKelasId);
      setEnrollments(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuka kembali nilai');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pengumuman Kampus Global */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-bold text-base uppercase">
              Pengumuman Kampus Global
            </h2>
          </div>
          <form onSubmit={handlePublishAnnouncement} className="space-y-3">
            <input
              type="text"
              required
              value={annJudul}
              onChange={(e) => setAnnJudul(e.target.value)}
              placeholder="Judul pengumuman (cth. Jadwal Pengisian KRS)..."
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <select
              value={annTargetRole}
              onChange={(e) => setAnnTargetRole(e.target.value as 'all' | UserRole)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="all">Semua Pengguna (All)</option>
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  Role: {r}
                </option>
              ))}
            </select>
            <textarea
              required
              rows={3}
              value={annKonten}
              onChange={(e) => setAnnKonten(e.target.value)}
              placeholder="Isi pengumuman resmi Biro Akademik (min. 10 karakter)..."
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Publikasikan Pengumuman
            </button>
          </form>

          {announcements.length > 0 && (
            <div className="space-y-2 max-h-48 overflow-y-auto pt-2 border-t border-zinc-200">
              {announcements.slice(0, 4).map((a) => (
                <div key={a.id} className="p-2.5 rounded-xl bg-[#F7F5F0] text-xs">
                  <div className="font-bold text-[#18181B]">{a.judul}</div>
                  <p className="text-zinc-600 line-clamp-2">{a.konten}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reopen Nilai Terfinalisasi */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-600" />
              <h2 className="font-display font-bold text-base uppercase">
                Reopen Nilai Terfinalisasi (Kontrol LKAM)
              </h2>
            </div>
            <select
              value={selectedKelasId}
              onChange={(e) => setSelectedKelasId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              {kelasList.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.mataKuliah.kodeMk} — {k.namaKelas}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {enrollments.length === 0 ? (
              <p className="text-xs text-zinc-500">Belum ada peserta di kelas ini.</p>
            ) : (
              enrollments.map((enr) => {
                const nilai = enr.nilaiAkhir;
                return (
                  <div
                    key={enr.id}
                    className="p-3 rounded-xl bg-[#F7F5F0] border border-zinc-200 text-xs space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong>{enr.mahasiswa.user.namaLengkap}</strong> (NIM {enr.mahasiswa.nim})
                      </div>
                      <span className="font-mono text-[11px] font-bold">
                        {nilai
                          ? `${nilai.nilaiHuruf} (${nilai.skorTotal}) • ${nilai.isFinalized ? 'TERFINALISASI' : 'DRAFT'}`
                          : 'Belum dinilai'}
                      </span>
                    </div>
                    {nilai && nilai.isFinalized && (
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={reopenReason[nilai.id] ?? ''}
                          onChange={(e) =>
                            setReopenReason((prev) => ({ ...prev, [nilai.id]: e.target.value }))
                          }
                          placeholder="Alasan reopen wajib min. 10 karakter..."
                          className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => void handleReopenNilai(nilai.id)}
                          className="px-3.5 py-1.5 rounded-full bg-amber-600 text-white font-mono text-[10px] font-bold uppercase hover:bg-amber-700 cursor-pointer"
                        >
                          Buka Kembali Nilai
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Monitoring Mutu & Rekap BAP Dosen */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-[#DC171F]" />
          <h2 className="font-display font-bold text-base uppercase">
            Monitoring Mutu Perkuliahan &amp; Rekap BAP Dosen
          </h2>
        </div>

        {bapRecap.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada kelas aktif untuk dimonitor.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[11px] uppercase text-zinc-500">
                  <th className="py-2.5 pr-4">Kelas &amp; MK</th>
                  <th className="py-2.5 pr-4">Dosen Pengampu</th>
                  <th className="py-2.5 pr-4">Kelengkapan BAP</th>
                  <th className="py-2.5">Catatan BAP Terbaru</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {bapRecap.map((row) => (
                  <tr key={row.kelas_id} className="align-top">
                    <td className="py-3 pr-4">
                      <div className="font-mono font-bold text-[#DC171F]">
                        {row.kode_mk} ({row.nama_kelas})
                      </div>
                      <div className="font-bold text-[#18181B]">{row.nama_mk}</div>
                      <div className="text-zinc-500">{row.enrolled_count} mahasiswa</div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-[#18181B]">{row.dosen_nama}</div>
                      <div className="font-mono text-[11px] text-zinc-500">
                        NIDN {row.dosen_nidn}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono">
                      <strong>
                        {row.bap_filled_count}/{row.total_sesi}
                      </strong>{' '}
                      sesi
                    </td>
                    <td className="py-3 text-zinc-600">
                      {row.latest_bap ? (
                        <div>
                          <div className="font-mono text-[10px] font-bold text-emerald-700">
                            P{row.latest_bap.pertemuan_ke}: {row.latest_bap.judul} (
                            {new Date(row.latest_bap.bap_recorded_at).toLocaleDateString('id-ID')})
                          </div>
                          <p className="line-clamp-2 mt-0.5">{row.latest_bap.bap_summary}</p>
                        </div>
                      ) : (
                        <span className="text-zinc-400">Belum ada BAP tercatat</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Monitoring Riwayat Pindah Jadwal Dosen */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-amber-700" />
          <h2 className="font-display font-extrabold text-xl uppercase">
            Monitoring Pindah Jadwal Sesi Dosen
          </h2>
        </div>
        {rescheduledList.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada riwayat perubahan jadwal sesi.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[11px] uppercase text-zinc-500">
                  <th className="py-2.5 pr-4">Kelas &amp; Sesi</th>
                  <th className="py-2.5 pr-4">Dosen</th>
                  <th className="py-2.5 pr-4">Jadwal Baru</th>
                  <th className="py-2.5">Alasan Perubahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {rescheduledList.map((item) => (
                  <tr key={item.id} className="align-top">
                    <td className="py-3 pr-4">
                      <div className="font-mono font-bold text-[#DC171F]">
                        {item.kelas.mataKuliah.kodeMk} ({item.kelas.namaKelas}) • P{item.pertemuanKe}
                      </div>
                      <div className="font-bold text-[#18181B]">{item.judul}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-[#18181B]">{item.kelas.dosen.user.namaLengkap}</div>
                      <div className="font-mono text-[10px] text-zinc-500">
                        NIDN {item.kelas.dosen.nidn}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px]">
                      {item.unlockAt ? new Date(item.unlockAt).toLocaleString('id-ID') : '-'}
                      <div className="text-[10px] text-zinc-500">{item.deliveryMode}</div>
                    </td>
                    <td className="py-3 text-zinc-700">{item.rescheduleReason ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
