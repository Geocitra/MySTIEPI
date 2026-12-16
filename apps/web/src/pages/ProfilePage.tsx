import { UpdatePublicProfileSchema } from '@mystiepi/shared';
import {
  Accessibility,
  ArrowUpRight,
  BookOpen,
  CreditCard,
  FileCheck2,
  GraduationCap,
  Package,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EditorialHeroBanner } from '../components/portal/EditorialHeroBanner';
import { formatRoleLabel } from '../lib/uiLabels';
import { useAuth } from '../context/AuthContext';
import {
  portalUserApi,
  studentProfileApi,
  studentRequestsApi,
  type DataChangeRequestItem,
  type StudentProfileDetailDto,
} from '../lib/api';
import { validateWithSchema } from '../lib/validation';
import { ChangePasswordCard } from './profile/ChangePasswordCard';
import { DataChangeRequestModal } from './profile/DataChangeRequestModal';
import { ProfileHeaderCard } from './profile/ProfileHeaderCard';
import { TabAlamatBahanAjar } from './profile/tabs/TabAlamatBahanAjar';
import { TabBerkasTerunggah } from './profile/tabs/TabBerkasTerunggah';
import { TabDataDiriKontak } from './profile/tabs/TabDataDiriKontak';
import { TabDifabelGuru } from './profile/tabs/TabDifabelGuru';
import { TabPendidikanTambahan } from './profile/tabs/TabPendidikanTambahan';

type ProfileTabId = 'data-diri' | 'pendidikan' | 'bahan-ajar' | 'difabel-guru' | 'berkas';

const PROFILE_TABS: ReadonlyArray<{
  id: ProfileTabId;
  label: string;
  icon: typeof UserCheck;
}> = [
  { id: 'data-diri', label: 'Data Diri & Informasi Kontak', icon: UserCheck },
  { id: 'pendidikan', label: 'Pendidikan Terakhir & Info Tambahan', icon: GraduationCap },
  { id: 'bahan-ajar', label: 'Alamat Kirim Bahan Ajar', icon: Package },
  { id: 'difabel-guru', label: 'Pendataan Difabel & Guru', icon: Accessibility },
  { id: 'berkas', label: 'Berkas Terunggah', icon: FileCheck2 },
];

export function ProfilePage() {
  const { user, refreshMe } = useAuth();
  const isMahasiswa = user?.primary_role === 'mahasiswa';
  const isPesertaUmum = user?.primary_role === 'peserta_umum';

  const [activeTab, setActiveTab] = useState<ProfileTabId>('data-diri');
  const [detail, setDetail] = useState<StudentProfileDetailDto | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [editingContact, setEditingContact] = useState(false);
  const [dataChangeOpen, setDataChangeOpen] = useState(false);

  const [requests, setRequests] = useState<DataChangeRequestItem[]>([]);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Peserta Umum form state
  const [pubNama, setPubNama] = useState(user?.nama_lengkap ?? '');
  const [pubNoHp, setPubNoHp] = useState(user?.no_hp ?? '');
  const [pubInstansi, setPubInstansi] = useState(user?.publicParticipantProfile?.instansi ?? '');
  const [pubJabatan, setPubJabatan] = useState(user?.publicParticipantProfile?.jabatan ?? '');
  const [pubSaving, setPubSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setPubNama(user.nama_lengkap ?? '');
    setPubNoHp(user.no_hp ?? '');
    setPubInstansi(user.publicParticipantProfile?.instansi ?? '');
    setPubJabatan(user.publicParticipantProfile?.jabatan ?? '');
  }, [user]);

  const loadStudentData = useCallback(async () => {
    if (!isMahasiswa) return;
    setLoadingDetail(true);
    try {
      const [detailRes, reqRes] = await Promise.all([
        studentProfileApi.getDetail(),
        studentRequestsApi.listMine(),
      ]);
      setDetail(detailRes.data);
      setRequests(reqRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat profil lengkap mahasiswa');
    } finally {
      setLoadingDetail(false);
    }
  }, [isMahasiswa]);

  useEffect(() => {
    void refreshMe();
    void loadStudentData();
  }, [refreshMe, loadStudentData]);

  if (!user) return null;

  const handleUploadAvatar = async (file: File | undefined) => {
    if (!file) return;
    setAvatarUploading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const up = await portalUserApi.uploadAvatar(file);
      await portalUserApi.updateMyAvatar(up.data.file_url);
      await Promise.all([refreshMe(), loadStudentData()]);
      setSuccessMsg('Foto profil berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui foto profil');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSavePublicProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const parsed = validateWithSchema(UpdatePublicProfileSchema, {
      nama_lengkap: pubNama,
      no_hp: pubNoHp || undefined,
      instansi: pubInstansi || undefined,
      jabatan: pubJabatan || undefined,
    });
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }
    setPubSaving(true);
    try {
      await portalUserApi.updateMyProfile(parsed.data);
      await refreshMe();
      setSuccessMsg('Profil peserta umum berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui profil');
    } finally {
      setPubSaving(false);
    }
  };

  const pendingRequestCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <EditorialHeroBanner
        name={user.nama_lengkap}
        avatarUrl={user.avatar_url}
        roleLabel={formatRoleLabel(user.primary_role)}
        identityTag={isMahasiswa && detail ? `NIM ${detail.nim}` : user.email}
        subtitle={
          isMahasiswa
            ? 'Kelola informasi kontak, alamat pengiriman bahan ajar, pendataan khusus, berkas persyaratan, serta pengajuan koreksi data vital.'
            : 'Informasi identitas resmi sivitas akademika dan manajemen data akun portal.'
        }
        onAvatarUpload={handleUploadAvatar}
        avatarUploading={avatarUploading}
        actions={
          isMahasiswa ? (
            <>
              <Link
                to="/dashboard/ktpu"
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#18181B] px-4 py-1.5 text-xs font-bold hover:bg-zinc-100 transition-colors"
              >
                <CreditCard className="w-3.5 h-3.5 text-[#DC171F]" />
                e-KTM &amp; KTPU
              </Link>
              <Link
                to="/dashboard/lkam"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 text-white px-4 py-1.5 text-xs font-bold hover:bg-white/20 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Transkrip LKAM
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </>
          ) : null
        }
      />

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
          {successMsg}
        </div>
      )}

      {isMahasiswa ? (
        loadingDetail && !detail ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center text-xs text-zinc-500">
            Memuat data induk mahasiswa...
          </div>
        ) : detail ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sticky Master Card */}
            <div className="lg:col-span-4 xl:col-span-3">
              <ProfileHeaderCard
                detail={detail}
                avatarUploading={avatarUploading}
                onUploadAvatar={handleUploadAvatar}
                onEditContact={() => {
                  setActiveTab('data-diri');
                  setEditingContact(true);
                }}
                onOpenDataChange={() => setDataChangeOpen(true)}
                pendingRequestCount={pendingRequestCount}
              />
            </div>

            {/* Right 5-Tab Workspace */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-5">
              <div
                role="tablist"
                aria-label="Kategori Profil Mahasiswa"
                className="flex flex-wrap gap-2 bg-white border border-zinc-200 rounded-2xl p-2 shadow-xs"
              >
                {PROFILE_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#DC171F] text-white shadow-xs'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-[#18181B]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeTab === 'data-diri' && (
                <TabDataDiriKontak
                  detail={detail}
                  editingContact={editingContact}
                  setEditingContact={setEditingContact}
                  onUpdated={(next) => setDetail(next)}
                  onOpenDataChange={() => setDataChangeOpen(true)}
                />
              )}
              {activeTab === 'pendidikan' && (
                <TabPendidikanTambahan detail={detail} onUpdated={(next) => setDetail(next)} />
              )}
              {activeTab === 'bahan-ajar' && (
                <TabAlamatBahanAjar detail={detail} onUpdated={(next) => setDetail(next)} />
              )}
              {activeTab === 'difabel-guru' && (
                <TabDifabelGuru detail={detail} onUpdated={(next) => setDetail(next)} />
              )}
              {activeTab === 'berkas' && (
                <TabBerkasTerunggah detail={detail} onRefresh={loadStudentData} />
              )}

              <ChangePasswordCard />
            </div>

            <DataChangeRequestModal
              open={dataChangeOpen}
              onClose={() => setDataChangeOpen(false)}
              detail={detail}
              requests={requests}
              onSubmitted={loadStudentData}
            />
          </div>
        ) : null
      ) : (
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs space-y-5 max-w-2xl">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
            <div>
              <h2 className="font-display font-extrabold text-base text-[#18181B]">
                {user.nama_lengkap}
              </h2>
              <p className="text-xs text-zinc-500">{user.email}</p>
            </div>
            <label className="px-3.5 py-1.5 rounded-full border border-zinc-300 text-xs font-bold hover:bg-zinc-50 cursor-pointer">
              {avatarUploading ? 'Mengunggah...' : 'Ganti Foto'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={avatarUploading}
                onChange={(e) => handleUploadAvatar(e.target.files?.[0])}
              />
            </label>
          </div>

          <form onSubmit={handleSavePublicProfile} className="space-y-4">
            <div className="text-xs text-zinc-500">
              <span className="font-bold text-[#18181B]">Role:</span> {user.primary_role}
              {user.dosenProfile && (
                <>
                  {' '}• <span className="font-bold">NIDN:</span> {user.dosenProfile.nidn} (
                  {user.dosenProfile.prodi?.namaProdi})
                </>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-600 mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={pubNama}
                onChange={(e) => setPubNama(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-600 mb-1">No. Handphone</label>
              <input
                type="text"
                value={pubNoHp}
                onChange={(e) => setPubNoHp(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            {isPesertaUmum && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">Instansi</label>
                  <input
                    type="text"
                    value={pubInstansi}
                    onChange={(e) => setPubInstansi(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">Jabatan</label>
                  <input
                    type="text"
                    value={pubJabatan}
                    onChange={(e) => setPubJabatan(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}
            <button
              type="submit"
              disabled={pubSaving}
              className="rounded-full bg-[#DC171F] hover:bg-red-700 text-white px-5 py-2 text-xs font-bold cursor-pointer"
            >
              {pubSaving ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </form>
        </div>
      )}

      {!isMahasiswa && (
        <div className="max-w-2xl">
          <ChangePasswordCard />
        </div>
      )}
    </div>
  );
}
