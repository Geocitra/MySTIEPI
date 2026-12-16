import { CreateDosenSchema, CreateMahasiswaSchema } from '@mystiepi/shared';
import { Plus, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { adminApi, type AdminUserItem } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';
import { AdminModal } from './AdminModal';
import { AdminPaginationBar } from './AdminPaginationBar';

interface AdminUsersTabProps {
  prodis: ProdiItem[];
  users: AdminUserItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminUsersTab({
  prodis,
  users,
  onRefresh,
  onError,
  onNotice,
}: AdminUsersTabProps) {
  const [userType, setUserType] = useState<'mahasiswa' | 'dosen'>('mahasiswa');
  const [uNama, setUNama] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPass, setUPass] = useState('');
  const [uCode, setUCode] = useState('');
  const [uProdiId, setUProdiId] = useState('');
  const [uDosenPaId, setUDosenPaId] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [nimBreakdown, setNimBreakdown] = useState('');

  useEffect(() => {
    if (!createOpen || userType !== 'mahasiswa' || !uProdiId) {
      setNimBreakdown('');
      return;
    }
    let active = true;
    adminApi
      .previewAcademicCode({ type: 'nim', prodi_id: uProdiId, angkatan: new Date().getFullYear() })
      .then((res) => {
        if (!active) return;
        setUCode(res.data.code);
        setNimBreakdown(res.data.breakdown);
      })
      .catch(() => {
        if (active) setNimBreakdown('');
      });
    return () => {
      active = false;
    };
  }, [createOpen, userType, uProdiId]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    onError(null);
    onNotice(null);
    if (userType === 'mahasiswa') {
      const parsed = validateWithSchema(CreateMahasiswaSchema, {
        nama_lengkap: uNama,
        email: uEmail,
        password: uPass,
        nim: uCode,
        prodi_id: uProdiId,
        angkatan: new Date().getFullYear(),
        ...(uDosenPaId ? { dosen_pa_id: uDosenPaId } : {}),
      });
      if ('message' in parsed) return onError(parsed.message);
      try {
        await adminApi.createMahasiswa(parsed.data);
        onNotice('Akun Mahasiswa berhasil dibuat.');
        setUNama('');
        setUEmail('');
        setUPass('');
        setUCode('');
        setCreateOpen(false);
        await onRefresh();
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Gagal membuat akun mahasiswa');
      }
    } else {
      const parsed = validateWithSchema(CreateDosenSchema, {
        nama_lengkap: uNama,
        email: uEmail,
        password: uPass,
        nidn: uCode,
        prodi_id: uProdiId,
        primary_role: 'dosen',
      });
      if ('message' in parsed) return onError(parsed.message);
      try {
        await adminApi.createDosen(parsed.data);
        onNotice('Akun Dosen berhasil dibuat.');
        setUNama('');
        setUEmail('');
        setUPass('');
        setUCode('');
        setCreateOpen(false);
        await onRefresh();
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Gagal membuat akun dosen');
      }
    }
  };

  const handleToggleUser = async (u: AdminUserItem) => {
    onError(null);
    try {
      await adminApi.updateUserStatus(u.id, { is_active: !u.isActive });
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengubah status user');
    }
  };

  const handleAssignDosenPa = async (userId: string, dosenPaId: string) => {
    onError(null);
    onNotice(null);
    try {
      await adminApi.assignDosenPa(userId, { dosen_pa_id: dosenPaId || null });
      onNotice('Dosen PA mahasiswa berhasil diperbarui.');
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menugaskan Dosen PA');
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter && u.primaryRole !== roleFilter) return false;
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.namaLengkap.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.mahasiswaProfile?.nim.toLowerCase().includes(q) ?? false) ||
      (u.dosenProfile?.nidn.toLowerCase().includes(q) ?? false)
    );
  });

  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cari pengguna"
              placeholder="Cari nama, email, NIM, atau NIDN..."
              value={userSearch}
              onChange={(e) => {
                setUserSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter role pengguna"
            className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="">Semua Role ({users.length})</option>
            <option value="mahasiswa">Mahasiswa</option>
            <option value="dosen">Dosen</option>
            <option value="admin_akademik">Admin Akademik</option>
            <option value="admin_keuangan">Admin Keuangan</option>
            <option value="admin_kemahasiswaan">Admin Kemahasiswaan</option>
            <option value="admin_academy">Admin Academy</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah Akun Sivitas
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
          Direktori Akun Sivitas ({filteredUsers.length})
        </div>
        {filteredUsers.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">
            Tidak ada akun yang cocok dengan filter pencarian.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pagedUsers.map((u) => (
              <div
                key={u.id}
                className="bg-[#F7F5F0] border border-zinc-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <strong>{u.namaLengkap}</strong> ({u.email})
                  <div className="font-mono text-[11px] text-zinc-500">
                    Role: {u.primaryRole}
                    {u.mahasiswaProfile ? ` • NIM ${u.mahasiswaProfile.nim}` : ''}
                    {u.dosenProfile ? ` • NIDN ${u.dosenProfile.nidn}` : ''}
                  </div>
                  {u.mahasiswaProfile && (
                    <div className="mt-1.5">
                      <select
                        value={u.mahasiswaProfile.dosenPaId ?? ''}
                        onChange={(e) => {
                          void handleAssignDosenPa(u.id, e.target.value);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-zinc-300 text-[11px]"
                      >
                        <option value="">-- Belum Ditugaskan (Pilih Dosen PA) --</option>
                        {users
                          .filter((d) => d.dosenProfile)
                          .map((d) => (
                            <option key={d.dosenProfile!.id} value={d.dosenProfile!.id}>
                              PA: {d.namaLengkap}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleUser(u)}
                  className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer ${
                    u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {u.isActive ? 'Aktif' : 'Non-Aktif'}
                </button>
              </div>
            ))}
          </div>
        )}
        <AdminPaginationBar
          page={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filteredUsers.length}
          onPageChange={setPage}
        />
      </div>

      <AdminModal
        open={createOpen}
        title="Tambah Akun Sivitas"
        subtitle="2. Admisi & Mahasiswa"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
          <select
            value={userType}
            onChange={(e) => setUserType(e.target.value as 'mahasiswa' | 'dosen')}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-bold"
          >
            <option value="mahasiswa">Mahasiswa</option>
            <option value="dosen">Dosen</option>
          </select>
          <input
            type="text"
            required
            placeholder="Nama Lengkap"
            value={uNama}
            onChange={(e) => setUNama(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="email"
              required
              placeholder="Email"
              value={uEmail}
              onChange={(e) => setUEmail(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <input
              type="password"
              required
              placeholder="Password (min 8)"
              value={uPass}
              onChange={(e) => setUPass(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <input
                type="text"
                required
                placeholder={userType === 'mahasiswa' ? 'NIM (atau AUTO)' : 'NIDN'}
                value={uCode}
                onChange={(e) => setUCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
              {userType === 'mahasiswa' && nimBreakdown && (
                <p className="text-[10px] font-mono text-zinc-500">{nimBreakdown}</p>
              )}
            </div>
            <select
              required
              value={uProdiId}
              onChange={(e) => setUProdiId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="">-- Pilih Prodi --</option>
              {prodis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.namaProdi}
                </option>
              ))}
            </select>
          </div>
          {userType === 'mahasiswa' && (
            <select
              value={uDosenPaId}
              onChange={(e) => setUDosenPaId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="">-- Dosen PA (Opsional) --</option>
              {users
                .filter((u) => u.dosenProfile)
                .map((d) => (
                  <option key={d.dosenProfile!.id} value={d.dosenProfile!.id}>
                    {d.namaLengkap} (NIDN {d.dosenProfile!.nidn})
                  </option>
                ))}
            </select>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Buat Akun
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
