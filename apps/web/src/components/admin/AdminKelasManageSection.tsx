import { UpdateKelasKuliahSchema } from '@mystiepi/shared';
import { Edit3, Users, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminApi, type AdminUserItem } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { lecturerApi, type ClassEnrollmentItem } from '../../lib/lecturerApi';
import type { KelasKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { AdminKelasRosterModal } from './AdminKelasRosterModal';
import { AdminPaginationBar } from './AdminPaginationBar';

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
  const [page, setPage] = useState(1);
  const [students, setStudents] = useState<AdminUserItem[]>([]);

  // Edit Kelas state
  const [editingKelas, setEditingKelas] = useState<KelasKuliahItem | null>(null);
  const [editNamaKelas, setEditNamaKelas] = useState('');
  const [editKuota, setEditKuota] = useState(40);
  const [editDosenId, setEditDosenId] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editMetode, setEditMetode] = useState('Tuweb / Tuton');
  const [editHari, setEditHari] = useState('');
  const [editJamMulai, setEditJamMulai] = useState('');
  const [editJamSelesai, setEditJamSelesai] = useState('');
  const [editLokasi, setEditLokasi] = useState('');
  const [editTanggalMulai, setEditTanggalMulai] = useState('');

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
      setStudents(Array.isArray(mhsRes.data) ? mhsRes.data : []);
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
    setEditMetode(k.metodePembelajaran || 'Tuweb / Tuton');
    setEditHari(k.hari || '');
    setEditJamMulai(k.jamMulai || '');
    setEditJamSelesai(k.jamSelesai || '');
    setEditLokasi(k.lokasi || '');
    setEditTanggalMulai(k.tanggalMulai ? k.tanggalMulai.slice(0, 10) : '');
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingKelas) return;
    const parsed = validateWithSchema(UpdateKelasKuliahSchema, {
      nama_kelas: editNamaKelas,
      kuota: editKuota,
      dosen_id: editDosenId,
      is_active: editIsActive,
      metode_pembelajaran: editMetode.trim() || null,
      hari: editHari.trim() || null,
      jam_mulai: editJamMulai.trim() || null,
      jam_selesai: editJamSelesai.trim() || null,
      lokasi: editLokasi.trim() || null,
      tanggal_mulai: editTanggalMulai.trim() || null,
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
          onChange={(e) => {
            setProdiFilter(e.target.value);
            setPage(1);
          }}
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
          {filteredKelas.slice((page - 1) * 10, page * 10).map((k) => (
            <div
              key={k.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono font-bold text-[#DC171F]">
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
                <div className="text-zinc-500 font-mono text-[10px]">
                  {k.hari || 'Fleksibel'}{' '}
                  {k.jamMulai && k.jamSelesai ? `(${k.jamMulai}–${k.jamSelesai})` : ''} •{' '}
                  {k.metodePembelajaran || 'Tuweb / Tuton'} • {k.lokasi || 'LMS MySTIEPI'}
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
      <AdminPaginationBar
        page={page}
        pageSize={10}
        totalItems={filteredKelas.length}
        onPageChange={setPage}
      />

      {/* Modal Edit Kelas */}
      {editingKelas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl text-xs max-h-[90vh] overflow-y-auto"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                  Metode Pembelajaran
                </label>
                <input
                  type="text"
                  placeholder="Tuweb / Tuton / TTM"
                  value={editMetode}
                  onChange={(e) => setEditMetode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                  Hari Kuliah
                </label>
                <input
                  type="text"
                  placeholder="cth. Senin"
                  value={editHari}
                  onChange={(e) => setEditHari(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                  Jam Mulai (HH:MM)
                </label>
                <input
                  type="text"
                  placeholder="08:00"
                  value={editJamMulai}
                  onChange={(e) => setEditJamMulai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                  Jam Selesai (HH:MM)
                </label>
                <input
                  type="text"
                  placeholder="10:30"
                  value={editJamSelesai}
                  onChange={(e) => setEditJamSelesai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                  Lokasi / Ruang
                </label>
                <input
                  type="text"
                  placeholder="LMS MySTIEPI / R.301"
                  value={editLokasi}
                  onChange={(e) => setEditLokasi(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                  Tanggal Mulai
                </label>
                <input
                  type="date"
                  value={editTanggalMulai}
                  onChange={(e) => setEditTanggalMulai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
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
                className="px-5 py-2 rounded-full bg-[#DC171F] text-white font-mono font-bold uppercase cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}
      <AdminPaginationBar
        page={page}
        pageSize={10}
        totalItems={filteredKelas.length}
        onPageChange={setPage}
      />

      {rosterKelas && (
        <AdminKelasRosterModal
          rosterKelas={rosterKelas}
          selectedStudentId={selectedStudentId}
          onSelectStudentId={setSelectedStudentId}
          availableStudents={availableStudents}
          rosterLoading={rosterLoading}
          enrollments={enrollments}
          onClose={() => setRosterKelas(null)}
          onAddStudent={(e) => void handleAddStudent(e)}
          onToggleStatus={(id, status) => void handleToggleStatus(id, status)}
        />
      )}
    </div>
  );
}
