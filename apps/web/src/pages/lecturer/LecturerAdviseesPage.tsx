import { CheckCircle2, GraduationCap, Search, Users, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPaginationBar } from '../../components/admin/AdminPaginationBar';
import { lecturerApi, type AdviseeItem } from '../../lib/lecturerApi';
import { formatKrsStatus } from '../../lib/uiLabels';

export function LecturerAdviseesPage() {
  const [advisees, setAdvisees] = useState<AdviseeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterDraftOnly, setFilterDraftOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [busyEnrollmentId, setBusyEnrollmentId] = useState<string | null>(null);
  const [confirmDropId, setConfirmDropId] = useState<string | null>(null);
  const pageSize = 8;

  const loadAdvisees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await lecturerApi.listAdvisees();
      setAdvisees(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar mahasiswa bimbingan PA');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdvisees();
  }, [loadAdvisees]);

  const handleUpdateKrs = async (enrollmentId: string, status: 'approved' | 'dropped') => {
    setError(null);
    setNotice(null);
    setBusyEnrollmentId(enrollmentId);
    try {
      await lecturerApi.updateKrsStatus(enrollmentId, status);
      setNotice(
        status === 'approved' ? 'KRS mahasiswa berhasil disetujui.' : 'KRS mahasiswa dibatalkan.'
      );
      setConfirmDropId(null);
      await loadAdvisees();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status KRS');
    } finally {
      setBusyEnrollmentId(null);
    }
  };

  const filteredAdvisees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return advisees.filter((m) => {
      if (filterDraftOnly && !m.enrollments.some((e) => e.status === 'draft')) return false;
      if (!q) return true;
      return (
        m.nim.toLowerCase().includes(q) ||
        m.user.namaLengkap.toLowerCase().includes(q) ||
        m.user.email.toLowerCase().includes(q)
      );
    });
  }, [advisees, search, filterDraftOnly]);

  const pagedAdvisees = filteredAdvisees.slice((page - 1) * pageSize, page * pageSize);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-5 py-4 sm:py-5 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            Perwalian Akademik (Dosen PA)
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Pantau mahasiswa bimbingan akademik dan setujui atau tinjau pengambilan KRS mereka.
          </p>
        </div>
        {advisees.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari NIM atau nama..."
                className="pl-8 pr-3 py-2 rounded-xl bg-white border border-zinc-300 text-xs w-52"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-zinc-300 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={filterDraftOnly}
                onChange={(e) => {
                  setFilterDraftOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#DC171F]"
              />
              <span>Hanya KRS Draft</span>
            </label>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs text-zinc-500">
          Memuat daftar mahasiswa bimbingan PA...
        </div>
      ) : advisees.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-2">
          <Users className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm text-zinc-600">
            Belum ada mahasiswa bimbingan PA yang ditugaskan ke akun Anda.
          </p>
        </div>
      ) : filteredAdvisees.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-2">
          <Users className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm text-zinc-600">
            Tidak ada mahasiswa bimbingan PA yang cocok dengan filter pencarian.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pagedAdvisees.map((m) => {
            const totalSks = m.enrollments
              .filter((e) => e.status !== 'dropped')
              .reduce((sum, e) => sum + e.kelas.mataKuliah.sks, 0);

            return (
              <div
                key={m.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-50 text-[#DC171F]">
                        NIM {m.nim}
                      </span>
                      <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#F7F5F0] text-zinc-700">
                        {m.prodi.namaProdi} ({m.prodi.jenjang}) • Angkatan {m.angkatan}
                      </span>
                      <span className="font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        {m.statusAkademik}
                      </span>
                    </div>
                    <h2 className="font-display font-bold text-lg text-[#18181B]">
                      {m.user.namaLengkap}
                    </h2>
                    <div className="text-xs text-zinc-500">{m.user.email}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {m.tuition_summary && (
                      <span
                        className={`px-3 py-2 rounded-xl font-mono text-[11px] font-bold ${
                          m.tuition_summary.overdue_count > 0
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : m.tuition_summary.pending_count > 0
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {m.tuition_summary.overdue_count > 0
                          ? `SPP Jatuh Tempo (${m.tuition_summary.overdue_count})`
                          : m.tuition_summary.pending_count > 0
                            ? `SPP Pending (${m.tuition_summary.pending_count})`
                            : 'SPP Lunas'}
                      </span>
                    )}
                    {m.academic_summary && (
                      <div className="px-3.5 py-2 rounded-xl bg-white border border-zinc-200 font-mono text-[11px]">
                        IPK: <strong>{m.academic_summary.ipk.toFixed(2)}</strong> • Lulus:{' '}
                        <strong>{m.academic_summary.total_sks_lulus} SKS</strong>
                      </div>
                    )}
                    <div className="px-4 py-2 rounded-xl bg-[#F7F5F0] font-mono text-xs">
                      <GraduationCap className="w-3.5 h-3.5 inline mr-1.5 text-[#DC171F]" />
                      Total SKS Diambil: <strong>{totalSks} SKS</strong>
                    </div>
                  </div>
                </div>

                {m.enrollments.length === 0 ? (
                  <p className="text-xs text-zinc-500">Mahasiswa ini belum mengambil KRS.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 font-mono text-[11px] uppercase text-zinc-500">
                          <th className="py-2 pr-4">Mata Kuliah</th>
                          <th className="py-2 pr-4">Semester</th>
                          <th className="py-2 pr-4">Status KRS</th>
                          <th className="py-2">Aksi PA</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {m.enrollments.map((enr) => (
                          <tr key={enr.id}>
                            <td className="py-2.5 pr-4">
                              <span className="font-mono font-bold text-[#DC171F]">
                                {enr.kelas.mataKuliah.kodeMk}
                              </span>{' '}
                              — {enr.kelas.mataKuliah.namaMk} ({enr.kelas.mataKuliah.sks} SKS, Kelas{' '}
                              {enr.kelas.namaKelas})
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-[11px] text-zinc-500">
                              {enr.kelas.tahunAkademik.nama}
                            </td>
                            <td className="py-2.5 pr-4">
                              <span
                                className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                  enr.status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : enr.status === 'draft'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {formatKrsStatus(enr.status)}
                              </span>
                            </td>
                            <td className="py-2.5">
                              <div className="flex flex-wrap gap-1.5">
                                {enr.status === 'draft' && (
                                  <button
                                    type="button"
                                    disabled={busyEnrollmentId === enr.id}
                                    onClick={() => void handleUpdateKrs(enr.id, 'approved')}
                                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 text-white font-mono text-[10px] font-bold uppercase hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />{' '}
                                    {busyEnrollmentId === enr.id ? '...' : 'Setujui'}
                                  </button>
                                )}
                                {enr.status !== 'dropped' &&
                                  (confirmDropId === enr.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={busyEnrollmentId === enr.id}
                                        onClick={() => void handleUpdateKrs(enr.id, 'dropped')}
                                        className="px-2.5 py-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50"
                                      >
                                        {busyEnrollmentId === enr.id ? '...' : 'Yakin?'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDropId(null)}
                                        className="px-2.5 py-1 rounded-full border border-zinc-300 bg-white text-zinc-600 font-mono text-[10px] font-bold uppercase cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={busyEnrollmentId === enr.id}
                                      onClick={() => setConfirmDropId(enr.id)}
                                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 font-mono text-[10px] font-bold uppercase hover:bg-red-100 cursor-pointer disabled:opacity-50"
                                    >
                                      <XCircle className="w-3 h-3" /> Drop
                                    </button>
                                  ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
          <AdminPaginationBar
            page={page}
            pageSize={pageSize}
            totalItems={filteredAdvisees.length}
            onPageChange={setPage}
          />
        </div>
      )}
    </section>
  );
}
