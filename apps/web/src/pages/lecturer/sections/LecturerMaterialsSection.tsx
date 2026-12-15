import { CreateSesiKuliahSchema } from '@mystiepi/shared';
import { CalendarClock, Edit3, Sparkles, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { LecturerBahanAjarCard } from '../../../components/lecturer/LecturerBahanAjarCard';
import { LecturerSesiManageModal } from '../../../components/lecturer/LecturerSesiManageModal';
import { lecturerApi } from '../../../lib/lecturerApi';
import type { SesiKuliahItem } from '../../../lib/studentApi';
import { validateWithSchema } from '../../../lib/validation';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerMaterialsSection() {
  const { kelasId, kelas, sesiList, refreshBaseData, setError, setNotice } =
    useLecturerClassContext();

  const [pertemuanKe, setPertemuanKe] = useState(sesiList.length > 0 ? sesiList.length : 0);
  const [sesiJudul, setSesiJudul] = useState('');
  const [sesiMode, setSesiMode] = useState<'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS'>(
    'ONLINE_ASYNC'
  );
  const [sesiGateMode, setSesiGateMode] = useState<'scheduled_auto' | 'lecturer_manual'>(
    'scheduled_auto'
  );
  const [sesiUnlockAt, setSesiUnlockAt] = useState('');
  const [sesiLockAt, setSesiLockAt] = useState('');
  const [initializingTuton, setInitializingTuton] = useState(false);
  const [manageModal, setManageModal] = useState<{
    sesi: SesiKuliahItem;
    mode: 'edit' | 'reschedule';
  } | null>(null);

  const handleInitTutonTemplate = async () => {
    setError(null);
    setNotice(null);
    setInitializingTuton(true);
    try {
      const res = await lecturerApi.initTutonTemplate(kelasId, {
        include_pendahuluan: true,
        delivery_mode: 'ONLINE_ASYNC',
      });
      setNotice(
        `Template Tuton selesai: ${res.data.created_sessions_count} sesi & ${res.data.created_discussions_count} forum diskusi dibuat.`
      );
      setPertemuanKe(9);
      await refreshBaseData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menginisialisasi template Tuton');
    } finally {
      setInitializingTuton(false);
    }
  };

  const handleCreateSesi = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateSesiKuliahSchema, {
      pertemuan_ke: pertemuanKe,
      judul: sesiJudul,
      delivery_mode: sesiMode,
      attendance_gate_mode: sesiGateMode,
      ...(sesiUnlockAt ? { unlock_at: new Date(sesiUnlockAt).toISOString() } : {}),
      ...(sesiLockAt ? { lock_at: new Date(sesiLockAt).toISOString() } : {}),
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    try {
      await lecturerApi.createSesi(kelasId, parsed.data);
      setNotice('Pertemuan kuliah berhasil ditambahkan.');
      setSesiJudul('');
      setSesiUnlockAt('');
      setSesiLockAt('');
      setPertemuanKe((prev) => prev + 1);
      await refreshBaseData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pertemuan');
    }
  };

  const handleDeleteSesi = async (sesi: SesiKuliahItem) => {
    setError(null);
    setNotice(null);
    try {
      await lecturerApi.deleteSesi(sesi.id);
      setNotice(`Pertemuan ${sesi.pertemuanKe} berhasil dihapus.`);
      await refreshBaseData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pertemuan');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 space-y-4">
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <div className="font-display font-bold uppercase text-[#18181B]">
              Struktur Tutorial Online (Pendahuluan + Sesi 1–8)
            </div>
            <p className="text-zinc-600">
              Buat otomatis Sesi 0 (RAT &amp; Tata Tertib), Sesi 1–8, dan Forum Diskusi Sesi
              (1, 2, 4, 6, 8) secara idempoten.
            </p>
          </div>
          <button
            type="button"
            disabled={initializingTuton}
            onClick={() => void handleInitTutonTemplate()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-[11px] font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            {initializingTuton ? 'Memproses...' : 'Inisialisasi Template Tuton (0–8)'}
          </button>
        </div>

        <form
          onSubmit={handleCreateSesi}
          className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
        >
          <h2 className="font-display font-extrabold text-lg uppercase">Tambah Pertemuan Kuliah</h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={0}
              max={32}
              value={pertemuanKe}
              onChange={(e) => setPertemuanKe(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <select
              value={sesiMode}
              onChange={(e) => {
                const mode = e.target.value as 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
                setSesiMode(mode);
                setSesiGateMode(mode === 'ONLINE_ASYNC' ? 'scheduled_auto' : 'lecturer_manual');
              }}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="ONLINE_ASYNC">Daring Mandiri (Asinkron)</option>
              <option value="ONLINE_SYNC">Tatap Maya (Sinkron)</option>
              <option value="OFFLINE_CAMPUS">Tatap Muka Kampus</option>
            </select>
          </div>
          <select
            aria-label="Mode Pembukaan Presensi"
            value={sesiGateMode}
            onChange={(e) =>
              setSesiGateMode(e.target.value as 'scheduled_auto' | 'lecturer_manual')
            }
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="scheduled_auto">Presensi: Buka Otomatis Sesuai Jadwal</option>
            <option value="lecturer_manual">Presensi: Dibuka Manual oleh Dosen (Anti-Bocor)</option>
          </select>
          <input
            type="text"
            required
            value={sesiJudul}
            onChange={(e) => setSesiJudul(e.target.value)}
            placeholder="Judul topik pertemuan..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Jadwal Mulai / Buka Sesi (Opsional)
              </label>
              <input
                type="datetime-local"
                value={sesiUnlockAt}
                onChange={(e) => setSesiUnlockAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Batas Tutup Presensi (Opsional)
              </label>
              <input
                type="datetime-local"
                value={sesiLockAt}
                onChange={(e) => setSesiLockAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
          >
            Simpan Pertemuan
          </button>
        </form>

        <div className="space-y-2">
          {sesiList.map((s) => (
            <div
              key={s.id}
              className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold">
                    {s.pertemuanKe === 0 ? 'Pendahuluan:' : `Pertemuan ${s.pertemuanKe}:`}
                  </span>{' '}
                  <span>{s.judul}</span>
                  {s.isRescheduled && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800">
                      Jadwal Pengganti
                    </span>
                  )}
                  {s.attendanceGateMode === 'lecturer_manual' && (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-700">
                      Buka Manual
                    </span>
                  )}
                </div>
                {(s.unlockAt || s.lockAt) && (
                  <div className="font-mono text-[10px] text-zinc-500 mt-0.5">
                    {s.unlockAt
                      ? `Mulai: ${new Date(s.unlockAt).toLocaleString('id-ID')}`
                      : 'Tanpa jadwal buka'}
                    {s.lockAt ? ` • Tutup: ${new Date(s.lockAt).toLocaleString('id-ID')}` : ''}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[11px] text-[#DC171F] mr-1">{s.deliveryMode}</span>
                <button
                  type="button"
                  onClick={() => setManageModal({ sesi: s, mode: 'edit' })}
                  title="Edit Sesi"
                  aria-label={`Edit Pertemuan ${s.pertemuanKe}`}
                  className="rounded-lg border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setManageModal({ sesi: s, mode: 'reschedule' })}
                  title="Pindah Jadwal"
                  aria-label={`Pindah Jadwal Pertemuan ${s.pertemuanKe}`}
                  className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteSesi(s)}
                  title="Hapus Sesi"
                  aria-label={`Hapus Pertemuan ${s.pertemuanKe}`}
                  className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-6">
        {kelas && (
          <LecturerBahanAjarCard
            mataKuliahId={kelas.mataKuliah.id}
            sesiList={sesiList}
            onRefresh={refreshBaseData}
            onError={setError}
            onNotice={setNotice}
          />
        )}
      </div>

      {manageModal && (
        <LecturerSesiManageModal
          sesi={manageModal.sesi}
          mode={manageModal.mode}
          onClose={() => setManageModal(null)}
          onError={setError}
          onSuccess={async (msg) => {
            setNotice(msg);
            await refreshBaseData();
          }}
        />
      )}
    </div>
  );
}
