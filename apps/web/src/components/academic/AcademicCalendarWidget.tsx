import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AcademicCalendarEventItem } from '../../lib/studentApi';

type CalendarMode = 'month' | 'week' | 'day';

interface AcademicCalendarWidgetProps {
  events: AcademicCalendarEventItem[];
}

const CATEGORY_COLORS: Record<AcademicCalendarEventItem['kategori'], string> = {
  REGISTRASI: 'bg-[#1D4ED8] text-white',
  PEMBAYARAN: 'bg-amber-500 text-[#18181B]',
  PERKULIAHAN: 'bg-emerald-600 text-white',
  UJIAN: 'bg-rose-600 text-white',
  YUDISIUM: 'bg-violet-600 text-white',
  UMUM: 'bg-zinc-700 text-white',
};

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toDateOnly(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function eventOverlapsDay(ev: AcademicCalendarEventItem, day: Date): boolean {
  const start = toDateOnly(new Date(ev.tanggalMulai));
  const end = toDateOnly(new Date(ev.tanggalSelesai));
  const target = toDateOnly(day);
  return target >= start && target <= end;
}

export function AcademicCalendarWidget({ events }: AcademicCalendarWidgetProps) {
  const today = useMemo(() => toDateOnly(new Date()), []);
  const [cursor, setCursor] = useState<Date>(() => toDateOnly(new Date()));
  const [mode, setMode] = useState<CalendarMode>('month');

  const isCurrentPeriod = useMemo(() => {
    if (mode === 'month') {
      return cursor.getFullYear() === today.getFullYear() && cursor.getMonth() === today.getMonth();
    }
    return isSameDay(cursor, today);
  }, [cursor, mode, today]);

  const handlePrev = () => {
    const next = new Date(cursor);
    if (mode === 'month') next.setMonth(next.getMonth() - 1);
    else if (mode === 'week') next.setDate(next.getDate() - 7);
    else next.setDate(next.getDate() - 1);
    setCursor(next);
  };

  const handleNext = () => {
    const next = new Date(cursor);
    if (mode === 'month') next.setMonth(next.getMonth() + 1);
    else if (mode === 'week') next.setDate(next.getDate() + 7);
    else next.setDate(next.getDate() + 1);
    setCursor(next);
  };

  const calendarDays = useMemo(() => {
    if (mode === 'day') return [cursor];
    if (mode === 'week') {
      const start = new Date(cursor);
      start.setDate(start.getDate() - start.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        return d;
      });
    }
    const firstOfMonth = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(firstOfMonth);
    start.setDate(start.getDate() - firstOfMonth.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [cursor, mode]);

  const headerTitle = useMemo(() => {
    if (mode === 'day') {
      return cursor.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
    return cursor.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  }, [cursor, mode]);

  return (
    <div className="space-y-5">
      {/* Toolbar Kalender */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-zinc-300 overflow-hidden bg-white">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Sebelumnya"
              className="px-2.5 py-1.5 hover:bg-zinc-100 text-zinc-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Berikutnya"
              className="px-2.5 py-1.5 border-l border-zinc-300 hover:bg-zinc-100 text-zinc-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            disabled={isCurrentPeriod}
            onClick={() => setCursor(today)}
            className="px-3 py-1.5 rounded-xl border border-zinc-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            Hari Ini
          </button>
        </div>

        <h3 className="font-display font-extrabold text-base sm:text-lg text-[#18181B] flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#1D4ED8]" />
          {headerTitle}
        </h3>

        <div className="inline-flex rounded-xl border border-zinc-300 overflow-hidden bg-white text-xs font-semibold">
          {(['month', 'week', 'day'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 capitalize cursor-pointer ${
                mode === m
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {m === 'month' ? 'Bulan' : m === 'week' ? 'Minggu' : 'Hari'}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Kalender */}
      {mode === 'day' ? (
        <div className="rounded-2xl border border-zinc-200 p-4 space-y-2 bg-zinc-50/50">
          {events.filter((ev) => eventOverlapsDay(ev, cursor)).length === 0 ? (
            <div className="text-xs text-zinc-500 py-6 text-center">
              Tidak ada agenda akademik pada tanggal ini.
            </div>
          ) : (
            events
              .filter((ev) => eventOverlapsDay(ev, cursor))
              .map((ev) => (
                <div
                  key={ev.id}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold ${CATEGORY_COLORS[ev.kategori]}`}
                >
                  <div>{ev.judul}</div>
                  {ev.deskripsi && <div className="font-normal opacity-90 mt-0.5">{ev.deskripsi}</div>}
                </div>
              ))
          )}
        </div>
      ) : (
        <div className="border border-zinc-200 rounded-2xl overflow-hidden bg-white">
          <div className="grid grid-cols-7 bg-zinc-50 border-b border-zinc-200">
            {DAY_NAMES.map((d) => (
              <div
                key={d}
                className="py-2 text-center font-mono text-[11px] font-bold uppercase text-zinc-500"
              >
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-zinc-200">
            {calendarDays.map((day) => {
              const inMonth = day.getMonth() === cursor.getMonth();
              const isToday = isSameDay(day, today);
              const dayEvents = events.filter((ev) => eventOverlapsDay(ev, day));
              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[86px] p-1.5 flex flex-col gap-1 ${
                    !inMonth && mode === 'month' ? 'bg-zinc-50/70 text-zinc-400' : 'bg-white'
                  } ${isToday ? 'bg-blue-50/40' : ''}`}
                >
                  <div className="flex justify-end">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-mono text-[11px] font-bold ${
                        isToday ? 'bg-[#1D4ED8] text-white' : ''
                      }`}
                    >
                      {day.getDate()}
                    </span>
                  </div>
                  <div className="space-y-0.5 overflow-hidden">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        title={ev.judul}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate ${CATEGORY_COLORS[ev.kategori]}`}
                      >
                        {ev.judul}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[10px] font-mono text-zinc-500 px-1">
                        +{dayEvents.length - 2} lainnya
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Keterangan Agenda */}
      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 space-y-2">
        <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
          Keterangan Agenda Akademik
        </div>
        {events.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada agenda akademik terjadwal pada masa ini.</p>
        ) : (
          <ul className="space-y-1.5">
            {events.map((ev) => (
              <li key={ev.id} className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${CATEGORY_COLORS[ev.kategori]}`}
                >
                  {ev.kategori}
                </span>
                <span className="font-bold text-[#18181B]">{ev.judul}:</span>
                <span className="text-zinc-600">
                  {new Date(ev.tanggalMulai).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}{' '}
                  –{' '}
                  {new Date(ev.tanggalSelesai).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
