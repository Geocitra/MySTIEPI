import { CreateDosenSchema, CreateMahasiswaSchema, USER_ROLES } from '@mystiepi/shared';
import { useState, type FormEvent } from 'react';
import { adminApi, type AdminUserItem } from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';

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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleCreateUser}
        className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
      >
        <h2 className="font-display font-bold text-base uppercase">Tambah Akun Sivitas</h2>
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
        <input
          type="email"
          required
          placeholder="Email"
          value={uEmail}
          onChange={(e) => setUEmail(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <input
          type="password"
          required
          placeholder="Password (min. 8)"
          value={uPass}
          onChange={(e) => setUPass(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <input
          type="text"
          required
          placeholder={userType === 'mahasiswa' ? 'NIM' : 'NIDN'}
          value={uCode}
          onChange={(e) => setUCode(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        />
        <select
          required
          value={uProdiId}
          onChange={(e) => setUProdiId(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
        >
          <option value="">-- Pilih Prodi --</option>
          {prodis.map((p) => (
            <option key={p.id} value={p.id}>
              {p.jenjang} {p.namaProdi}
            </option>
          ))}
        </select>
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
        <button
          type="submit"
          className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
        >
          Buat Akun
        </button>
      </form>

      <div className="lg:col-span-7 space-y-2">
        <input
          type="search"
          aria-label="Cari pengguna"
          placeholder="Cari nama, email, NIM, atau NIDN..."
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
          className="w-full px-3.5 py-2 rounded-xl bg-white border border-zinc-300 text-xs"
        />
        {users
          .filter((u) => {
            const q = userSearch.trim().toLowerCase();
            if (!q) return true;
            return (
              u.namaLengkap.toLowerCase().includes(q) ||
              u.email.toLowerCase().includes(q) ||
              (u.mahasiswaProfile?.nim.toLowerCase().includes(q) ?? false) ||
              (u.dosenProfile?.nidn.toLowerCase().includes(q) ?? false)
            );
          })
          .map((u) => (
          <div
            key={u.id}
            className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs"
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
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) void handleAssignDosenPa(u.id, e.target.value);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-zinc-300 text-[11px]"
                  >
                    <option value="">-- Tugaskan / Ubah Dosen PA --</option>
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
        <div className="text-[11px] font-mono text-zinc-400">
          Total role didukung: {USER_ROLES.join(', ')}
        </div>
      </div>
    </div>
  );
}
