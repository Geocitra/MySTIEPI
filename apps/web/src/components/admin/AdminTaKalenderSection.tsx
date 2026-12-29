import {
  CALENDAR_EVENT_CATEGORIES,
  CreateAcademicCalendarEventSchema,
  type CalendarEventCategory,
} from '@mystiepi/shared';
import { CalendarDays, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminApi, type TahunAkademikItem } from '../../lib/adminApi';
import type { AcademicCalendarEventItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { AdminAcademicPolicyCard } from './AdminAcademicPolicyCard';
import { AdminModal } from './AdminModal';
import { AdminTahunAkademikCard } from './AdminTahunAkademikCard';

interface AdminTaKalenderSectionProps {
  tahuns: TahunAkademikItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminTaKalenderSection({
  tahuns,
  onRefresh,
  onError,
  onNotice,
}: AdminTaKalenderSectionProps) {
  const [selectedTaId, setSelectedTaId] = useState('');
  const [events, setEvents] = useState<AcademicCalendarEventItem[]>([]);
  const [taModalOpen, setTaModalOpen] = useState(false);
  const [evModalOpen, setEvModalOpen] = useState(false);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);

  const [evJudul, setEvJudul] = useState('');
  const [evKategori, setEvKategori] = useState<CalendarEventCategory>('PERKULIAHAN');
  const [evMulai, setEvMulai] = useState('');
  const [evSelesai, setEvSelesai] = useState('');
  const [evDeskripsi, setEvDeskripsi] = useState('');

  useEffect(() => {
    if (tahuns.length > 0 && !selectedTaId) {
      const active = tahuns.find((t) => t.isActive) ?? tahuns[0];
      setSelectedTaId(active.id);
    }
  }, [tahuns, selectedTaId]);

  const loadCalendar = useCallback(async () => {
    try {
      const res = await adminApi.listCalendarEvents(selectedTaId || undefined);
      setEvents(res.data.events);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat agenda kalender akademik');
    }
  }, [selectedTaId, onError]);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);

  const handleActivateTa = async (taId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.activateTahunAkademik(taId);
      onNotice('Tahun Akademik aktif berhasil diperbarui.');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengaktifkan tahun akademik');
    }
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateAcademicCalendarEventSchema, {
      tahun_akademik_id: selectedTaId,
      judul: evJudul,
      kategori: evKategori,
      tanggal_mulai: evMulai,
      tanggal_selesai: evSelesai,
      ...(evDeskripsi.trim() ? { deskripsi: evDeskripsi.trim() } : {}),
      is_published: true,
    });
    if ('message' in parsed) return onError(parsed.message);
    onError(null);
    onNotice(null);
    try {
      await adminApi.createCalendarEvent(parsed.data);
      onNotice('Agenda kalender akademik berhasil ditambahkan.');
      setEvJudul('');
      setEvDeskripsi('');
      setEvModalOpen(false);
      await loadCalendar();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menambahkan agenda kalender akademik');
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.deleteCalendarEvent(eventId);
      onNotice('Agenda kalender akademik berhasil dihapus.');
      await loadCalendar();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus agenda kalender');
    }
  };

  const activeTa = tahuns.find((t) => t.isActive);

  return (
    <div className="space-y-5">
      {/* Highlight Tahun Akademik Aktif & Toolbar */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
            SEMESTER AKTIF SAAT INI
          </div>
          {activeTa ? (
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span className="font-display font-bold text-base text-[#18181B]">
                {activeTa.kode} — {activeTa.nama}
              </span>
            </div>
          ) : (
            <div className="text-xs font-semibold text-amber-700">
              Belum ada Tahun Akademik yang diaktifkan. Pilih salah satu di bawah.
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTaModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-300 bg-white text-[#18181B] font-mono text-xs font-bold uppercase hover:bg-zinc-100 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Tahun Akademik
          </button>
          <button
            type="button"
            onClick={() => setEvModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Agenda Kalender
          </button>
        </div>
      </div>

      {/* Daftar Tahun Akademik */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
          Daftar Tahun Akademik ({tahuns.length})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {tahuns.map((ta) => (
            <div
              key={ta.id}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 ${
                ta.isActive
                  ? 'bg-emerald-50/70 border-emerald-300'
                  : 'bg-[#F7F5F0] border-zinc-200'
              }`}
            >
              <div>
                <div className="font-mono font-bold text-[#18181B]">{ta.kode}</div>
                <div className="text-zinc-600">{ta.nama}</div>
              </div>
              {ta.isActive ? (
                <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-700 text-white">
                  Aktif
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleActivateTa(ta.id)}
                  className="font-mono text-[10px] font-bold uppercase px-3 py-1 rounded-full bg-white border border-zinc-300 hover:bg-zinc-100 cursor-pointer"
                >
                  Aktifkan
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Kebijakan Presensi, GPS & Selfie */}
      <AdminAcademicPolicyCard onError={onError} onNotice={onNotice} />

      {/* Tabel Agenda Kalender Akademik */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#DC171F]" />
            <h3 className="font-display font-bold text-base uppercase">
              Agenda Kalender Akademik ({events.length})
            </h3>
          </div>
          <select
            value={selectedTaId}
            onChange={(e) => setSelectedTaId(e.target.value)}
            aria-label="Filter Tahun Akademik Kalender"
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            {tahuns.map((t) => (
              <option key={t.id} value={t.id}>
                {t.kode} — {t.nama}
              </option>
            ))}
          </select>
        </div>

        {events.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">
            Belum ada agenda kalender akademik pada semester ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[10px] uppercase text-zinc-500">
                  <th className="py-2 pr-3">Kategori</th>
                  <th className="py-2 pr-3">Judul Agenda</th>
                  <th className="py-2 pr-3">Rentang Tanggal</th>
                  <th className="py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-[#DC171F] uppercase">
                      {ev.kategori}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-[#18181B]">{ev.judul}</div>
                      {ev.deskripsi && <div className="text-zinc-500">{ev.deskripsi}</div>}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-zinc-600">
                      {new Date(ev.tanggalMulai).toLocaleDateString('id-ID')} –{' '}
                      {new Date(ev.tanggalSelesai).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-2.5 text-right">
                      {confirmDeleteEventId === ev.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteEventId(null);
                              void handleDeleteEvent(ev.id);
                            }}
                            className="px-2.5 py-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEventId(null)}
                            className="px-2.5 py-1 rounded-full bg-white border border-zinc-300 text-zinc-700 font-mono text-[10px] font-bold uppercase cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEventId(ev.id)}
                          aria-label={`Hapus agenda ${ev.judul}`}
                          className="p-1.5 rounded-full border border-zinc-300 text-red-600 hover:border-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminModal
        open={taModalOpen}
        title="Tambah Tahun Akademik Baru"
        subtitle="1. Persiapan Semester"
        onClose={() => setTaModalOpen(false)}
      >
        <AdminTahunAkademikCard
          tahuns={tahuns}
          onRefresh={async () => {
            setTaModalOpen(false);
            await onRefresh();
          }}
          onError={onError}
          onNotice={onNotice}
        />
      </AdminModal>

      <AdminModal
        open={evModalOpen}
        title="Tambah Agenda Kalender Akademik"
        subtitle="1. Persiapan Semester"
        onClose={() => setEvModalOpen(false)}
      >
        <form onSubmit={handleCreateEvent} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Kategori</span>
              <select
                value={evKategori}
                onChange={(e) => setEvKategori(e.target.value as CalendarEventCategory)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                {CALENDAR_EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Judul Agenda</span>
              <input
                type="text"
                required
                value={evJudul}
                onChange={(e) => setEvJudul(e.target.value)}
                placeholder="Ujian Akhir Semester"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Tanggal Mulai</span>
              <input
                type="date"
                required
                value={evMulai}
                onChange={(e) => setEvMulai(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Tanggal Selesai</span>
              <input
                type="date"
                required
                value={evSelesai}
                onChange={(e) => setEvSelesai(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
          </div>
          <label className="block space-y-1 text-[11px]">
            <span className="font-mono font-bold uppercase text-zinc-500">Deskripsi (Opsional)</span>
            <textarea
              rows={2}
              value={evDeskripsi}
              onChange={(e) => setEvDeskripsi(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEvModalOpen(false)}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#DC171F] text-white text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Simpan Agenda
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
