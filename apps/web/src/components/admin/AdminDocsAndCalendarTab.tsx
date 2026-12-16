import {
  CALENDAR_EVENT_CATEGORIES,
  CreateAcademicCalendarEventSchema,
  MAHASISWA_DOC_STATUSES,
  ReviewMahasiswaDocumentSchema,
  type CalendarEventCategory,
  type MahasiswaDocStatus,
} from '@mystiepi/shared';
import {
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  PlusCircle,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  adminApi,
  type AdminMahasiswaDocumentItem,
  type TahunAkademikItem,
} from '../../lib/adminApi';
import { downloadAuthenticatedFile } from '../../lib/api';
import type { AcademicCalendarEventItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminDocsAndCalendarTabProps {
  tahuns: TahunAkademikItem[];
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminDocsAndCalendarTab({
  tahuns,
  onError,
  onNotice,
}: AdminDocsAndCalendarTabProps) {
  // MahasiswaDocument state
  const [docStatusFilter, setDocStatusFilter] = useState<MahasiswaDocStatus | ''>('');
  const [docs, setDocs] = useState<AdminMahasiswaDocumentItem[]>([]);
  const [docNotes, setDocNotes] = useState<Record<string, string>>({});
  const [loadingDocs, setLoadingDocs] = useState(true);

  // Calendar Event state
  const [selectedTaId, setSelectedTaId] = useState('');
  const [events, setEvents] = useState<AcademicCalendarEventItem[]>([]);
  const [evJudul, setEvJudul] = useState('');
  const [evKategori, setEvKategori] = useState<CalendarEventCategory>('PERKULIAHAN');
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);
  const [evMulai, setEvMulai] = useState('');
  const [evSelesai, setEvSelesai] = useState('');
  const [evDeskripsi, setEvDeskripsi] = useState('');

  useEffect(() => {
    if (tahuns.length > 0 && !selectedTaId) {
      const active = tahuns.find((t) => t.isActive) ?? tahuns[0];
      setSelectedTaId(active.id);
    }
  }, [tahuns, selectedTaId]);

  const loadDocs = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const res = await adminApi.listMahasiswaDocuments(
        docStatusFilter === '' ? undefined : docStatusFilter
      );
      setDocs(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat berkas mahasiswa');
    } finally {
      setLoadingDocs(false);
    }
  }, [docStatusFilter, onError]);

  const loadCalendar = useCallback(async () => {
    try {
      const res = await adminApi.listCalendarEvents(selectedTaId || undefined);
      setEvents(res.data.events);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat agenda kalender akademik');
    }
  }, [selectedTaId, onError]);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);

  const handleReviewDoc = async (docId: string, status: 'verified' | 'revision_needed') => {
    const parsed = validateWithSchema(ReviewMahasiswaDocumentSchema, {
      status,
      ...(docNotes[docId]?.trim() ? { catatan: docNotes[docId].trim() } : {}),
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await adminApi.reviewMahasiswaDocument(docId, parsed.data);
      onNotice(
        status === 'verified'
          ? 'Berkas mahasiswa berhasil diverifikasi.'
          : 'Permintaan revisi berkas mahasiswa berhasil dikirim.'
      );
      await loadDocs();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memproses verifikasi berkas');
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
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await adminApi.createCalendarEvent(parsed.data);
      onNotice('Agenda kalender akademik berhasil ditambahkan.');
      setEvJudul('');
      setEvDeskripsi('');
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

  return (
    <div className="space-y-6">
      {/* Panel 1: Verifikasi Berkas Mahasiswa */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-extrabold text-lg uppercase">
              Verifikasi Berkas Mahasiswa ({docs.length})
            </h2>
          </div>
          <select
            value={docStatusFilter}
            onChange={(e) => setDocStatusFilter(e.target.value as MahasiswaDocStatus | '')}
            aria-label="Filter status berkas mahasiswa"
            className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 font-medium"
          >
            <option value="">Semua Status</option>
            {MAHASISWA_DOC_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loadingDocs ? (
          <p className="font-mono text-zinc-500">Memuat daftar berkas mahasiswa...</p>
        ) : docs.length === 0 ? (
          <p className="text-zinc-500">Belum ada berkas mahasiswa untuk filter ini.</p>
        ) : (
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 rounded-xl bg-[#F7F5F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#18181B]">
                      {doc.mahasiswa.user.namaLengkap} ({doc.mahasiswa.nim})
                    </span>
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-white border border-zinc-300 font-bold text-[#DC171F]">
                      {doc.jenisDokumen}
                    </span>
                    <span
                      className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded-full font-bold ${
                        doc.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : doc.status === 'revision_needed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>
                  <div className="text-zinc-600">
                    {doc.mahasiswa.prodi.jenjang} {doc.mahasiswa.prodi.namaProdi} •{' '}
                    <button
                      type="button"
                      onClick={() =>
                        void downloadAuthenticatedFile(
                          doc.fileUrl,
                          `${doc.mahasiswa.nim}-${doc.jenisDokumen.toLowerCase()}.pdf`
                        )
                      }
                      className="inline-flex items-center gap-1 font-mono font-bold text-[#DC171F] hover:underline cursor-pointer"
                    >
                      Lihat File Berkas <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                  {doc.catatan && (
                    <div className="text-[11px] text-zinc-600">Catatan: {doc.catatan}</div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    type="text"
                    placeholder="Catatan verifikasi / alasan revisi..."
                    value={docNotes[doc.id] ?? ''}
                    onChange={(e) => setDocNotes((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                    aria-label={`Catatan berkas ${doc.mahasiswa.nim} ${doc.jenisDokumen}`}
                    className="px-3 py-1.5 rounded-xl bg-white border border-zinc-300"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReviewDoc(doc.id, 'verified')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verifikasi
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewDoc(doc.id, 'revision_needed')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Minta Revisi
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Panel 2: Manajemen Kalender Akademik */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-xs">
        <form
          onSubmit={handleCreateEvent}
          className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-extrabold text-base uppercase">
              Tambah Agenda Kalender Akademik
            </h2>
          </div>

          <select
            required
            value={selectedTaId}
            onChange={(e) => setSelectedTaId(e.target.value)}
            aria-label="Tahun Akademik Kalender"
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          >
            {tahuns.map((t) => (
              <option key={t.id} value={t.id}>
                {t.kode} - {t.nama}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={evKategori}
              onChange={(e) => setEvKategori(e.target.value as CalendarEventCategory)}
              aria-label="Kategori Agenda Kalender"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            >
              {CALENDAR_EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={evJudul}
              onChange={(e) => setEvJudul(e.target.value)}
              placeholder="Judul agenda (mis. Ujian Akhir Semester)"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase text-zinc-500">Tanggal Mulai</span>
              <input
                type="date"
                required
                value={evMulai}
                onChange={(e) => setEvMulai(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
            </label>
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase text-zinc-500">Tanggal Selesai</span>
              <input
                type="date"
                required
                value={evSelesai}
                onChange={(e) => setEvSelesai(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
            </label>
          </div>

          <textarea
            rows={2}
            value={evDeskripsi}
            onChange={(e) => setEvDeskripsi(e.target.value)}
            placeholder="Deskripsi singkat agenda (opsional)..."
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
          />

          <button
            type="submit"
            disabled={!selectedTaId}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> Simpan Agenda Kalender
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-extrabold text-base uppercase">
            Daftar Agenda Kalender Terjadwal ({events.length})
          </h2>
          {events.length === 0 ? (
            <p className="text-zinc-500">Belum ada agenda kalender pada tahun akademik ini.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-[#F7F5F0] flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                      {ev.kategori} • {new Date(ev.tanggalMulai).toLocaleDateString('id-ID')} –{' '}
                      {new Date(ev.tanggalSelesai).toLocaleDateString('id-ID')}
                    </div>
                    <div className="font-bold text-[#18181B]">{ev.judul}</div>
                    {ev.deskripsi && <div className="text-zinc-600">{ev.deskripsi}</div>}
                  </div>
                  {confirmDeleteEventId === ev.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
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
                      className="p-1.5 rounded-full bg-white border border-zinc-300 text-red-600 hover:border-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
