import { CreateSesiKuliahSchema } from '@mystiepi/shared';
import { CalendarClock, Edit3, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { LecturerBahanAjarCard } from '../../../components/lecturer/LecturerBahanAjarCard';
import { LecturerSesiManageModal } from '../../../components/lecturer/LecturerSesiManageModal';
import { LecturerSessionStepper } from '../../../components/lecturer/LecturerSessionStepper';
import { SessionActivitiesBlock } from '../../../components/lecturer/SessionActivitiesBlock';
import { SessionAttendanceLiveBapBlock } from '../../../components/lecturer/SessionAttendanceLiveBapBlock';
import { PortalModal } from '../../../components/ui/PortalModal';
import { lecturerApi } from '../../../lib/lecturerApi';
import type { SesiKuliahItem } from '../../../lib/studentApi';
import { formatDeliveryMode } from '../../../lib/uiLabels';
import { validateWithSchema } from '../../../lib/validation';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerMaterialsSection() {
  const { kelasId, kelas, sesiList, refreshBaseData, setError, setNotice } =
    useLecturerClassContext();

  const [selectedSesiId, setSelectedSesiId] = useState(sesiList[0]?.id ?? '');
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
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creatingSesi, setCreatingSesi] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [manageModal, setManageModal] = useState<{
    sesi: SesiKuliahItem;
    mode: 'edit' | 'reschedule';
  } | null>(null);

  useEffect(() => {
    if (sesiList.length === 0) {
      setSelectedSesiId('');
      return;
    }
    if (!sesiList.some((s) => s.id === selectedSesiId)) {
      setSelectedSesiId(sesiList[0].id);
    }
  }, [sesiList, selectedSesiId]);

  const selectedSesi = sesiList.find((s) => s.id === selectedSesiId) ?? sesiList[0] ?? null;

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
    setCreatingSesi(true);
    try {
      const res = await lecturerApi.createSesi(kelasId, parsed.data);
      setNotice('Pertemuan kuliah berhasil ditambahkan.');
      setSesiJudul('');
      setSesiUnlockAt('');
      setSesiLockAt('');
      setPertemuanKe((prev) => prev + 1);
      setCreateModalOpen(false);
      setSelectedSesiId(res.data.id);
      await refreshBaseData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pertemuan');
    } finally {
      setCreatingSesi(false);
    }
  };

  const handleDeleteSesi = async (sesi: SesiKuliahItem) => {
    setError(null);
    setNotice(null);
    setDeletingId(sesi.id);
    try {
      await lecturerApi.deleteSesi(sesi.id);
      setNotice(`Pertemuan ${sesi.pertemuanKe} berhasil dihapus.`);
      setConfirmDeleteId(null);
      await refreshBaseData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pertemuan');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div data-tour="dosen-sesi-selector">
        <LecturerSessionStepper
          sesiList={sesiList}
          selectedSesiId={selectedSesi?.id ?? ''}
          initializingTuton={initializingTuton}
          onSelectSesi={setSelectedSesiId}
          onOpenCreateSesi={() => setCreateModalOpen(true)}
          onInitTutonTemplate={() => void handleInitTutonTemplate()}
        />
      </div>

      {selectedSesi && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase">
                {selectedSesi.pertemuanKe === 0
                  ? 'Pendahuluan (Sesi 0)'
                  : `Pertemuan ${selectedSesi.pertemuanKe}`}
              </span>
              <span className="font-mono text-[11px] font-bold text-[#DC171F]">
                {formatDeliveryMode(selectedSesi.deliveryMode)}
              </span>
              {selectedSesi.isRescheduled && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800">
                  Jadwal Pengganti
                </span>
              )}
            </div>
            <h3 className="font-display font-extrabold text-xl uppercase text-[#18181B]">
              {selectedSesi.judul}
            </h3>
            {selectedSesi.deskripsi ? (
              <p className="text-xs text-zinc-600 leading-relaxed max-w-3xl">
                {selectedSesi.deskripsi}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setManageModal({ sesi: selectedSesi, mode: 'edit' })}
                className="font-mono text-[11px] font-bold text-[#DC171F] hover:underline cursor-pointer"
              >
                + Tulis pengantar singkat pertemuan ini
              </button>
            )}
            {(selectedSesi.unlockAt || selectedSesi.lockAt) && (
              <div className="font-mono text-[11px] text-zinc-500">
                {selectedSesi.unlockAt
                  ? `Mulai: ${new Date(selectedSesi.unlockAt).toLocaleString('id-ID')}`
                  : 'Tanpa jadwal buka'}
                {selectedSesi.lockAt
                  ? ` • Tutup: ${new Date(selectedSesi.lockAt).toLocaleString('id-ID')}`
                  : ''}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setManageModal({ sesi: selectedSesi, mode: 'edit' })}
              aria-label={`Edit Pertemuan ${selectedSesi.pertemuanKe}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit Sesi
            </button>
            <button
              type="button"
              onClick={() => setManageModal({ sesi: selectedSesi, mode: 'reschedule' })}
              aria-label={`Pindah Jadwal Pertemuan ${selectedSesi.pertemuanKe}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              <CalendarClock className="h-3.5 w-3.5" /> Pindah Jadwal
            </button>
            {confirmDeleteId === selectedSesi.id ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={deletingId === selectedSesi.id}
                  onClick={() => void handleDeleteSesi(selectedSesi)}
                  className="rounded-full bg-red-600 px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-white cursor-pointer disabled:opacity-50"
                >
                  {deletingId === selectedSesi.id ? '...' : 'Yakin?'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-zinc-600 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(selectedSesi.id)}
                aria-label={`Hapus Pertemuan ${selectedSesi.pertemuanKe}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Hapus
              </button>
            )}
          </div>
        </div>
      )}

      {kelas && (
        <div data-tour="dosen-submodul-area">
          <LecturerBahanAjarCard
            mataKuliahId={kelas.mataKuliah.id}
            sesiList={sesiList}
            defaultSesiId={selectedSesi?.id ?? ''}
            onRefresh={refreshBaseData}
            onError={setError}
            onNotice={setNotice}
          />
        </div>
      )}

      {selectedSesi && (
        <>
          <SessionAttendanceLiveBapBlock
            kelasId={kelasId}
            sesi={selectedSesi}
            onRefreshClass={refreshBaseData}
            onError={setError}
            onNotice={setNotice}
          />
          <SessionActivitiesBlock
            kelasId={kelasId}
            sesi={selectedSesi}
            sesiList={sesiList}
            onError={setError}
            onNotice={setNotice}
          />
        </>
      )}

      <PortalModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Tambah Pertemuan Kuliah"
        subtitle="Struktur Sesi Perkuliahan"
      >
        <form onSubmit={handleCreateSesi} className="space-y-3">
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
              <option value="ONLINE_ASYNC">Belajar Mandiri (Tuton)</option>
              <option value="ONLINE_SYNC">Tatap Muka Maya (Live)</option>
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
            <option value="lecturer_manual">
              Presensi: Dibuka Manual oleh Dosen (Terkunci Hingga Dibuka)
            </option>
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
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creatingSesi}
              className="px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
            >
              {creatingSesi ? 'Menyimpan...' : 'Simpan Pertemuan'}
            </button>
          </div>
        </form>
      </PortalModal>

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
