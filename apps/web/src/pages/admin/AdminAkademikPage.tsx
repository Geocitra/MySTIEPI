import { hasAnyRole, ROLE_GROUPS, type UserRole } from '@mystiepi/shared';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext';
import { AdminBerkasVerifySection } from '../../components/admin/AdminBerkasVerifySection';
import { AdminControlBapTab } from '../../components/admin/AdminControlBapTab';
import { AdminKelasJadwalSection } from '../../components/admin/AdminKelasJadwalSection';
import { AdminCmsTab, AdminLayananTab } from '../../components/admin/AdminLayananCmsTab';
import { AdminPmbTab } from '../../components/admin/AdminPmbTab';
import { AdminProdiMkSection } from '../../components/admin/AdminProdiMkSection';
import { AdminTaKalenderSection } from '../../components/admin/AdminTaKalenderSection';
import { AdminTuitionTab } from '../../components/admin/AdminTuitionTab';
import { AdminUsersTab } from '../../components/admin/AdminUsersTab';
import {
  adminApi,
  type AdminDataChangeItem,
  type AdminTicketItem,
  type AdminUserItem,
  type MataKuliahItem,
  type PmbApplicantAdminItem,
  type TahunAkademikItem,
} from '../../lib/adminApi';
import type { ProdiItem } from '../../lib/api';

type TabKey =
  | 'akademik'
  | 'kalender_ta'
  | 'kelas_jadwal'
  | 'pmb'
  | 'berkas'
  | 'users'
  | 'tuition'
  | 'kontrol'
  | 'layanan'
  | 'cms';

const VALID_TABS: readonly TabKey[] = [
  'akademik',
  'kalender_ta',
  'kelas_jadwal',
  'pmb',
  'berkas',
  'users',
  'tuition',
  'kontrol',
  'layanan',
  'cms',
];

function getAllowedTabsForRole(role: UserRole | undefined): readonly TabKey[] {
  if (role === 'super_admin') return VALID_TABS;
  if (role === 'admin_keuangan') return ['tuition'];
  if (role === 'admin_kemahasiswaan') return ['pmb', 'berkas', 'users', 'layanan', 'cms'];
  return ['akademik', 'kalender_ta', 'kelas_jadwal', 'kontrol', 'cms'];
}

function parseTabParam(raw: string | null, allowedTabs: readonly TabKey[]): TabKey {
  const normalized = raw === 'berkas_kalender' ? 'kalender_ta' : raw;
  if (normalized && (allowedTabs as readonly string[]).includes(normalized)) {
    return normalized as TabKey;
  }
  return allowedTabs[0] ?? 'akademik';
}

export function AdminAkademikPage() {
  const auth = useOptionalAuth();
  const role = auth?.user?.primary_role;
  const allowedTabs = useMemo(() => getAllowedTabsForRole(role), [role]);
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<TabKey>(() => parseTabParam(searchParams.get('tab'), allowedTabs));

  useEffect(() => {
    const parsed = parseTabParam(searchParams.get('tab'), allowedTabs);
    setTab((prev) => (prev === parsed ? prev : parsed));
  }, [searchParams, allowedTabs]);
  const [prodis, setProdis] = useState<ProdiItem[]>([]);
  const [tahuns, setTahuns] = useState<TahunAkademikItem[]>([]);
  const [mks, setMks] = useState<MataKuliahItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [applicants, setApplicants] = useState<PmbApplicantAdminItem[]>([]);
  const [tickets, setTickets] = useState<AdminTicketItem[]>([]);
  const [dataChanges, setDataChanges] = useState<AdminDataChangeItem[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setError(null);
    const canAcademic = hasAnyRole(role, ROLE_GROUPS.ACADEMIC_ADMIN);
    const canStudentAffairs = hasAnyRole(role, ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN);
    const canUsers = hasAnyRole(role, ROLE_GROUPS.ALL_DIRECTORATE_ADMIN);
    try {
      const [pRes, taRes, mkRes, uRes, aRes, tRes, dcRes] = await Promise.all([
        adminApi.listProdi(),
        adminApi.listTahunAkademik(),
        canAcademic ? adminApi.listMataKuliah() : Promise.resolve({ data: [] as MataKuliahItem[] }),
        canUsers ? adminApi.listUsers() : Promise.resolve({ data: [] as AdminUserItem[] }),
        canStudentAffairs
          ? adminApi.listPmbApplicants()
          : Promise.resolve({ data: [] as PmbApplicantAdminItem[] }),
        canStudentAffairs
          ? adminApi.listTickets()
          : Promise.resolve({ data: [] as AdminTicketItem[] }),
        canStudentAffairs
          ? adminApi.listStudentRequests()
          : Promise.resolve({ data: [] as AdminDataChangeItem[] }),
      ]);
      setProdis(pRes.data);
      setTahuns(taRes.data);
      setMks(mkRes.data);
      setUsers(Array.isArray(uRes.data) ? uRes.data : []);
      setApplicants(aRes.data);
      setTickets(tRes.data);
      setDataChanges(dcRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data admin direktorat');
    }
  }, [role]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const dosenProfiles = users
    .filter((u) => u.dosenProfile)
    .map((u) => ({ id: u.dosenProfile!.id, nama: u.namaLengkap, nidn: u.dosenProfile!.nidn }));

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {tab === 'akademik' && (
        <AdminProdiMkSection
          prodis={prodis}
          mks={mks}
          onRefresh={loadAll}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'kalender_ta' && (
        <AdminTaKalenderSection
          tahuns={tahuns}
          onRefresh={loadAll}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'kelas_jadwal' && (
        <AdminKelasJadwalSection
          prodis={prodis}
          tahuns={tahuns}
          mks={mks}
          dosenProfiles={dosenProfiles}
          onRefresh={loadAll}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'users' && (
        <AdminUsersTab
          prodis={prodis}
          users={users}
          onRefresh={loadAll}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'pmb' && (
        <AdminPmbTab
          tahuns={tahuns}
          applicants={applicants}
          onRefresh={loadAll}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'berkas' && <AdminBerkasVerifySection onError={setError} onNotice={setNotice} />}

      {tab === 'layanan' && (
        <AdminLayananTab
          tickets={tickets}
          dataChanges={dataChanges}
          onRefresh={loadAll}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'cms' && <AdminCmsTab onError={setError} onNotice={setNotice} />}

      {tab === 'tuition' && (
        <AdminTuitionTab
          tahuns={tahuns}
          prodis={prodis}
          users={users}
          onError={setError}
          onNotice={setNotice}
        />
      )}

      {tab === 'kontrol' && (
        <AdminControlBapTab onError={setError} onNotice={setNotice} />
      )}
    </section>
  );
}
