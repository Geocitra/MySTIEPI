import { UpdateKelasKuliahSchema } from '@mystiepi/shared';
import { CheckCircle2, Edit3, UserPlus, Users, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminApi, type AdminUserItem } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { lecturerApi, type ClassEnrollmentItem } from '../../lib/lecturerApi';
import type { KelasKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminKelasManageSectionProps {
  prodis: ProdiItem[];
  dosenProfiles: Array<{ id: string; nama: string; nidn: string }>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminKelasManageSection({
  prodis,
  dosenProfiles,
  onError,
  onNotice,
}: AdminKelasManageSectionProps) {
  const [kelasList, setKelasList] = useState<KelasKuliahItem[]>([]);
  const [prodiFilter, setProdiFilter] = useState('');
  const [students, setStudents] = useState<AdminUserItem[]>([]);

  // Edit Kelas state
  const [editingKelas, setEditingKelas] = useState<KelasKuliahItem | null>(null);
  const [editNamaKelas, setEditNamaKelas] = useState('');
  const [editKuota, setEditKuota] = useState(40);
  const [editDosenId, setEditDosenId] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);

  // Roster Modal state
  const [rosterKelas, setRosterKelas] = useState<KelasKuliahItem | null>(null);
  const [enrollments, setEnrollments] = useState<ClassEnrollmentItem[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [rosterLoading, setRosterLoading] = useState(false);

  const loadKelas = useCallback(async () => {
    try {
      const [kRes, mhsRes] = await Promise.all([
        adminApi.listKelas(true),
        adminApi.listUsers('mahasiswa'),
      ]);
      setKelasList(kRes.data);
      setStudents(mhsRes.data.items);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar kelas kuliah');
    }
  }, [onError]);

  useEffect(() => {
    void loadKelas();
  }, [loadKelas]);

  const openEdit = (k: KelasKuliahItem) => {
    setEditingKelas(k);
    setEditNamaKelas(k.namaKelas);
    setEditKuota(k.kuota);
    setEditDosenId(k.dosen.id);
    setEditIsActive(k.isActive !== false);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingKelas) return;
    const parsed = validateWithSchema(UpdateKelasKuliahSchema, {
      nama_kelas: editNamaKelas,
      kuota: editKuota,
      dosen_id: editDosenId,
      is_active: editIsActive,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    try {
      await adminApi.updateKelas(editingKelas.id, parsed.data);
      onNotice(`Kelas ${editNamaKelas} berhasil diperbarui.`);
      setEditingKelas(null);
      await loadKelas();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memperbarui kelas');
    }
  };

  const openRoster = async (k: KelasKuliahItem) => {
    setRosterKelas(k);
    setSelectedStudentId('');
    setRosterLoading(true);
    try {
      const res = await lecturerApi.listEnrollmentsByKelas(k.id);
      setEnrollments(res.data);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat daftar peserta kelas');
    } finally {
      setRosterLoading(false);
    }
  };

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!rosterKelas || !selectedStudentId) return;
    onError(null);
    onNotice(null);
    try {
      await adminApi.enrollStudentByAdmin({
        kelas_id: rosterKelas.id,
        mahasiswa_id: selectedStudentId,
      });
      onNotice('Mahasiswa berhasil ditempatkan ke kelas.');
      setSelectedStudentId('');
      await Promise.all([openRoster(rosterKelas), loadKelas()]);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menambahkan mahasiswa ke kelas');
    }
  };

  const handleToggleStatus = async (enrollmentId: string, status: 'approved' | 'dropped') => {
    if (!rosterKelas) return;
    onError(null);
    try {
      await lecturerApi.updateKrsStatus(enrollmentId, status);
      await Promise.all([openRoster(rosterKelas), loadKelas()]);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memperbarui status peserta');
    }
  };

  const filteredKelas = prodiFilter
    ? kelasList.filter((k) => k.mataKuliah.prodi?.id === prodiFilter)
    : kelasList;

  const enrolledMhsIds = new Set(
    enrollments.filter((e) => e.status !== 'dropped').map((e) => e.mahasiswa.id)
  );
  const availableStudents = students.filter(
    (s) => s.mahasiswaProfile?.id && !enrolledMhsIds.has(s.mahasiswaProfile.id)
  );

  return (
    <div className="md:col-span-2 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base uppercase">
            Daftar Kelas &amp; Penempatan Mahasiswa ({filteredKelas.length})
          </h2>
          <p className="text-xs text-zinc-500">
            Kelola dosen pengampu, kuota, status aktif kelas, serta daftar mahasiswa per kelas.
          </p>
        </div>
        <select
          value={prodiFilter}
          onChange={(e) => setProdiFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        >
          <option value="">Semua Program Studi</option>
          {prodis.map((p) => (
            <option key={p.id} value={p.id}>
              {p.kodeProdi} — {p.namaProdi}
            </option>
          ))}
        </select>
      </div>

      {filteredKelas.length === 0 ? (
        <p className="text-xs text-zinc-500">Belum ada kelas kuliah dibuka.</p>
      ) : (
        <div className="divide-y divide-zinc-200 border-y border-zinc-200">
          {filteredKelas.map((k) => (
            <div
              key={k.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono font-bold text-[#1D4ED8]">
                    {k.mataKuliah.kodeMk} • Kelas {k.namaKelas}
                  </span>
                  {k.mataKuliah.prodi && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#F7F5F0] text-zinc-700">
                      {k.mataKuliah.prodi.namaProdi}
                    </span>
                  )}
                  <span
                    className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      k.isActive === false
                        ? 'bg-zinc-200 text-zinc-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {k.isActive === false ? 'Non-Aktif' : 'Aktif'}
                  </span>
                </div>
                <div className="font-semibold text-[#18181B]">{k.mataKuliah.namaMk}</div>
                <div className="text-zinc-500 font-mono text-[11px]">
                  {k.tahunAkademik.nama} • Dosen: {k.dosen.user.namaLengkap} • Peserta:{' '}
                  {k._count?.enrollments ?? 0}/{k.kuota}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(k)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-300 font-mono text-[10px] font-bold uppercase hover:bg-[#F7F5F0] cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => void openRoster(k)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase hover:bg-zinc-800 cursor-pointer"
                >
                  <Users className="w-3 h-3" /> Peserta ({k._count?.enrollments ?? 0})
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Edit Kelas */}
      {editingKelas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base uppercase">
                Edit Kelas {editingKelas.mataKuliah.kodeMk} — {editingKelas.namaKelas}
              </h3>
              <button
                type="button"
                onClick={() => setEditingKelas(null)}
                className="p-1 rounded-full hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Nama Kelas
              </label>
              <input
                type="text"
                required
                value={editNamaKelas}
                onChange={(e) => setEditNamaKelas(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Dosen Pengampu
              </label>
              <select
                value={editDosenId}
                onChange={(e) => setEditDosenId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              >
                {dosenProfiles.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nama} ({d.nidn})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Kuota Mahasiswa
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={editKuota}
                onChange={(e) => setEditKuota(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
            </div>
            <label className="flex items-center gap-2 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editIsActive}
                onChange={(e) => setEditIsActive(e.target.checked)}
              />
              Kelas Aktif (dibuka untuk KRS &amp; perkuliahan)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingKelas(null)}
                className="px-4 py-2 rounded-full border border-zinc-300 font-mono font-bold uppercase cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#1D4ED8] text-white font-mono font-bold uppercase cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Kelola Peserta Kelas */}
      {rosterKelas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-xl text-xs max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base uppercase">
                  Peserta {rosterKelas.mataKuliah.namaMk} (Kelas {rosterKelas.namaKelas})
                </h3>
                <p className="text-zinc-500">
                  Tambahkan mahasiswa secara langsung atau kelola status persetujuan KRS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRosterKelas(null)}
                className="p-1 rounded-full hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="flex flex-wrap gap-2">
              <select
                required
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              >
                <option value="">-- Pilih Mahasiswa untuk Ditempatkan --</option>
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.mahasiswaProfile!.id}>
                    {s.namaLengkap} ({s.mahasiswaProfile!.nim})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#1D4ED8] text-white font-mono font-bold uppercase cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" /> Tambah
              </button>
            </form>

            {rosterLoading ? (
              <p className="text-zinc-500 font-mono">Memuat peserta...</p>
            ) : enrollments.length === 0 ? (
              <p className="text-zinc-500">Belum ada mahasiswa di kelas ini.</p>
            ) : (
              <div className="divide-y divide-zinc-200 border-y border-zinc-200">
                {enrollments.map((enr) => (
                  <div
                    key={enr.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold">{enr.mahasiswa.user.namaLengkap}</div>
                      <div className="font-mono text-[10px] text-zinc-500">
                        NIM {enr.mahasiswa.nim} • Status: {enr.status.toUpperCase()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {enr.status === 'draft' && (
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(enr.id, 'approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Setujui
                        </button>
                      )}
                      {enr.status !== 'dropped' && (
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(enr.id, 'dropped')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" /> Keluarkan
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
