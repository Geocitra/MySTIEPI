import { ArrowUpRight, CalendarClock, Clock, MapPin, Search, UserCheck, Video } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentApi, type StudentScheduleResponse } from '../../lib/studentApi';

export function StudentPenjadwalanPage() {
  const [data, setData] = useState<StudentScheduleResponse | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<'ALL' | 'TUWEB' | 'TTM' | 'PRAKTIK'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    studentApi
      .getStudentSchedule(selectedPeriod || undefined)
      .then((res) => {
        setData(res.data);
        if (!selectedPeriod && res.data.selected_period_id) {
          setSelectedPeriod(res.data.selected_period_id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat jadwal'))
      .finally(() => setLoading(false));
  }, [selectedPeriod]);

  const filtered = useMemo(() => {
    const list = data?.schedules ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((item) => {
      if (methodFilter !== 'ALL') {
        const m = item.metode.toLowerCase();
        if (methodFilter === 'TUWEB' && !m.includes('tuweb') && !m.includes('tuton')) return false;
        if (methodFilter === 'TTM' && !m.includes('ttm') && !m.includes('hybrid')) return false;
        if (methodFilter === 'PRAKTIK' && !m.includes('praktik')) return false;
      }
      if (!q) return true;
      return (
        item.kode_mk.toLowerCase().includes(q) ||
        item.nama_mk.toLowerCase().includes(q) ||
        item.nama_tutor.toLowerCase().includes(q) ||
        item.lokasi.toLowerCase().includes(q) ||
        item.hari.toLowerCase().includes(q)
      );
    });
  }, [data, query, methodFilter]);

  const selectedPeriodLabel = useMemo(() => {
    const p = data?.periods.find((item) => item.id === selectedPeriod);
    return p ? `Masa ${p.kode} — ${p.nama}` : '';
  }, [data, selectedPeriod]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#DC171F]">
            DASHBOARD // PENJADWALAN PERKULIAHAN
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase mt-1">
            Penjadwalan TTM / Tuweb / Praktik
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-1">
            Jadwal mingguan Tutorial Tatap Muka, Webinar, dan Praktik lengkap dengan tutor, ruang,
            dan tautan kelas aktif.
          </p>
        </div>

        {selectedPeriodLabel && (
          <div className="px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 font-mono text-[11px] font-bold text-[#DC171F]">
            {selectedPeriodLabel}
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {data && (data.draft_krs_count ?? 0) > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            Terdapat <strong>{data.draft_krs_count} KRS berstatus draft</strong> menunggu persetujuan
            Dosen PA. Jadwal hanya menampilkan kelas KRS yang sudah disetujui.
          </span>
          <Link
            to="/dashboard/krs"
            className="px-3.5 py-1.5 rounded-full bg-amber-800 text-white font-mono text-[10px] font-bold uppercase shrink-0"
          >
            Buka Halaman KRS
          </Link>
        </div>
      )}

      <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
        {/* Toolbar Filter */}
        <div className="p-4 sm:p-5 border-b border-zinc-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-zinc-50/60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-display font-extrabold text-sm text-[#18181B] mr-2">
              <CalendarClock className="w-4 h-4 text-[#DC171F]" />
              Jadwal ({filtered.length})
            </span>

            {(['ALL', 'TUWEB', 'TTM', 'PRAKTIK'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMethodFilter(tab)}
                className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                  methodFilter === tab
                    ? 'bg-[#18181B] text-white'
                    : 'bg-white border border-zinc-300 text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                {tab === 'ALL' ? 'Semua' : tab}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {data && data.periods.length > 0 && (
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                aria-label="Pilih Masa Akademik"
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-[#18181B]"
              >
                {data.periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    Masa {p.kode} - {p.nama}
                  </option>
                ))}
              </select>
            )}

            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari MK, tutor, hari..."
                className="rounded-xl border border-zinc-300 bg-white pl-8 pr-3 py-2 text-xs w-full sm:w-56 focus:outline-none focus:border-[#DC171F]"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-zinc-500">Memuat jadwal perkuliahan...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-zinc-500">
            Data jadwal tidak ditemukan untuk filter saat ini.
          </div>
        ) : (
          <>
            {/* Desktop Clean 6-Column Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-zinc-100/80 border-b border-zinc-200 font-mono text-[10px] uppercase tracking-wider text-zinc-600">
                    <th className="py-3 pl-5 pr-3 w-10">#</th>
                    <th className="py-3 px-4">Mata Kuliah &amp; Metode</th>
                    <th className="py-3 px-4">Tutor / Dosen</th>
                    <th className="py-3 px-4">Jadwal Pertemuan</th>
                    <th className="py-3 px-4">Lokasi / Ruang</th>
                    <th className="py-3 pl-4 pr-5 text-right">Akses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filtered.map((row, idx) => (
                    <tr key={row.enrollment_id} className="hover:bg-red-50/30 transition-colors">
                      <td className="py-4 pl-5 pr-3 font-mono text-zinc-400 align-middle">
                        {idx + 1}
                      </td>
                      <td className="py-4 px-4 align-middle">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-red-50 text-[#DC171F]">
                            {row.kode_mk}
                          </span>
                          <span className="font-mono text-[10px] text-zinc-500">
                            Sem {row.semester_paket} • {row.sks} SKS • Kelas {row.nama_kelas}
                          </span>
                        </div>
                        <div className="font-display font-bold text-sm text-[#18181B] mt-1">
                          {row.nama_mk}
                        </div>
                        <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700 font-mono text-[10px] font-semibold whitespace-nowrap">
                          {row.metode}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-middle">
                        <div className="font-semibold text-[#18181B]">{row.nama_tutor}</div>
                        <div className="font-mono text-[10px] text-zinc-500 mt-0.5">
                          NIDN {row.kode_tutor}
                        </div>
                        <div className="text-[11px] text-zinc-500">{row.email_tutor}</div>
                      </td>
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-mono text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          {row.hari}, {row.jam}
                        </span>
                        <div className="font-mono text-[10px] text-zinc-500 mt-1.5">
                          Mulai:{' '}
                          {row.tanggal_mulai
                            ? new Date(row.tanggal_mulai).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '-'}
                        </div>
                      </td>
                      <td className="py-4 px-4 align-middle">
                        <div className="font-semibold text-[#18181B] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <span>{row.lokasi}</span>
                        </div>
                        <div className="text-[11px] text-zinc-500 pl-5 mt-0.5">
                          {row.unit_kampus}
                        </div>
                      </td>
                      <td className="py-4 pl-4 pr-5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1.5">
                          <Link
                            to={`/elearning/kelas/${row.kelas_id}/sesi`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#DC171F] hover:bg-red-700 text-white px-3.5 py-1.5 text-[11px] font-bold transition-colors"
                          >
                            Buka Ruang <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                          {row.next_live_session && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                              <Video className="w-3 h-3" />
                              Live:{' '}
                              {new Date(row.next_live_session.scheduledAt).toLocaleDateString(
                                'id-ID',
                                { day: 'numeric', month: 'short' }
                              )}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-zinc-200">
              {filtered.map((row) => (
                <div key={row.enrollment_id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-red-50 text-[#DC171F]">
                          {row.kode_mk}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          Kelas {row.nama_kelas} • {row.sks} SKS
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-sm text-[#18181B] mt-1">
                        {row.nama_mk}
                      </h3>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700 font-mono text-[10px] font-semibold shrink-0">
                      {row.metode}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 text-xs text-zinc-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-semibold text-[#18181B]">
                        {row.hari}, {row.jam}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span>{row.nama_tutor}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span>{row.lokasi}</span>
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-zinc-400">{row.unit_kampus}</span>
                    <Link
                      to={`/elearning/kelas/${row.kelas_id}/sesi`}
                      className="inline-flex items-center gap-1 rounded-full bg-[#DC171F] text-white px-3.5 py-1.5 text-[11px] font-bold"
                    >
                      Buka Ruang <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
