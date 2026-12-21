import { Calendar, Megaphone, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PortalPaginationBar } from '../../components/ui/PortalPaginationBar';
import { AcademicCalendarWidget } from '../../components/academic/AcademicCalendarWidget';
import {
  studentApi,
  type AcademicCalendarResponse,
  type AnnouncementItem,
} from '../../lib/studentApi';

export function StudentPengumumanPage() {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [calendarData, setCalendarData] = useState<AcademicCalendarResponse | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filteredAnnouncements = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return announcements;
    return announcements.filter(
      (a) => a.judul.toLowerCase().includes(q) || a.konten.toLowerCase().includes(q)
    );
  }, [announcements, search]);
  const pagedAnnouncements = filteredAnnouncements.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      studentApi.listAnnouncements(),
      studentApi.listCalendarEvents(selectedPeriod || undefined),
    ])
      .then(([annRes, calRes]) => {
        setAnnouncements(annRes.data);
        setCalendarData(calRes.data);
        if (!selectedPeriod && calRes.data.selected_period_id) {
          setSelectedPeriod(calRes.data.selected_period_id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat pengumuman'))
      .finally(() => setLoading(false));
  }, [selectedPeriod]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-5 py-4 sm:py-5 space-y-4">
      <div>
        <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#DC171F]">
          DASHBOARD // PENGUMUMAN &amp; KALENDER
        </div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase mt-1">
          Pengumuman &amp; Kalender Akademik
        </h1>
        <p className="text-xs sm:text-sm text-zinc-600 mt-1">
          Pantau pengumuman resmi akademik serta jadwal batas registrasi, pembayaran, Tuton, dan
          ujian semester.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {/* Card 1: Daftar Pengumuman */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-extrabold text-base text-[#18181B]">
              Pengumuman ({filteredAnnouncements.length})
            </h2>
          </div>
          {announcements.length > 0 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari pengumuman..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs w-48"
              />
            </div>
          )}
        </div>

        {loading && announcements.length === 0 ? (
          <div className="text-xs text-zinc-500 py-4">Memuat pengumuman...</div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="text-xs text-zinc-500 py-6 text-center bg-zinc-50 rounded-xl border border-dashed border-zinc-200">
            Belum ada Pengumuman
          </div>
        ) : (
          <>
            <div className="divide-y divide-zinc-100">
              {pagedAnnouncements.map((a) => (
              <article key={a.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-[#18181B]">{a.judul}</h3>
                  <span className="font-mono text-[10px] text-zinc-400">
                    {new Date(a.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed whitespace-pre-line">
                  {a.konten}
                </p>
              </article>
            ))}
            </div>
            <PortalPaginationBar
              page={page}
              pageSize={pageSize}
              totalItems={filteredAnnouncements.length}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Card 2: Kalender Akademik */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-extrabold text-base text-[#18181B]">
              Kalender Akademik
            </h2>
          </div>

          {calendarData && calendarData.periods.length > 0 && (
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              aria-label="Pilih Masa Akademik"
              className="rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B]"
            >
              {calendarData.periods.map((p) => (
                <option key={p.id} value={p.id}>
                  Masa {p.kode} - {p.nama}
                </option>
              ))}
            </select>
          )}
        </div>

        <AcademicCalendarWidget events={calendarData?.events ?? []} />
      </div>
    </section>
  );
}
