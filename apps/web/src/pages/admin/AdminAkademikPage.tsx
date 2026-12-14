import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  MessageSquare,
  Newspaper,
  Users,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminControlBapTab } from '../../components/admin/AdminControlBapTab';
import { AdminDocsAndCalendarTab } from '../../components/admin/AdminDocsAndCalendarTab';
import { AdminCmsTab, AdminLayananTab } from '../../components/admin/AdminLayananCmsTab';
import { AdminMasterAkademikTab } from '../../components/admin/AdminMasterAkademikTab';
import { AdminPmbTab } from '../../components/admin/AdminPmbTab';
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
  | 'tuition'
  | 'users'
  | 'pmb'
  | 'berkas_kalender'
  | 'layanan'
  | 'cms'
  | 'kontrol';

export function AdminAkademikPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') as TabKey | null;
  const [tab, setTab] = useState<TabKey>(
    initialTab &&
      [
        'akademik',
        'tuition',
        'users',
        'pmb',
        'berkas_kalender',
        'layanan',
        'cms',
        'kontrol',
      ].includes(initialTab)
      ? initialTab
      : 'akademik'
  );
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
    try {
      const [pRes, taRes, mkRes, uRes, aRes, tRes, dcRes] = await Promise.all([
        adminApi.listProdi(),
        adminApi.listTahunAkademik(),
        adminApi.listMataKuliah(),
        adminApi.listUsers(),
        adminApi.listPmbApplicants(),
        adminApi.listTickets(),
        adminApi.listStudentRequests(),
      ]);
      setProdis(pRes.data);
      setTahuns(taRes.data);
      setMks(mkRes.data);
      setUsers(uRes.data.items);
      setApplicants(aRes.data);
      setTickets(tRes.data);
      setDataChanges(dcRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data admin akademik');
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const dosenProfiles = users
    .filter((u) => u.dosenProfile)
    .map((u) => ({ id: u.dosenProfile!.id, nama: u.namaLengkap, nidn: u.dosenProfile!.nidn }));

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
          Admin Akademik &amp; Operasional Kampus
        </h1>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3">
        {(
          [
            { key: 'akademik', label: 'Master Akademik', icon: BookOpen },
            { key: 'tuition', label: 'Tagihan SPP', icon: Wallet },
            { key: 'users', label: 'Users & Role', icon: Users },
            { key: 'pmb', label: 'PMB & Konversi NIM', icon: GraduationCap },
            { key: 'berkas_kalender', label: 'Berkas & Kalender', icon: CalendarDays },
            { key: 'layanan', label: 'PPID & Ubah Data', icon: MessageSquare },
            { key: 'cms', label: 'Pusat Unduh & CMS', icon: Newspaper },
            { key: 'kontrol', label: 'Kontrol, Pengumuman & BAP', icon: ClipboardCheck },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
                tab === t.key ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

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
        <AdminMasterAkademikTab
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

      {tab === 'berkas_kalender' && (
        <AdminDocsAndCalendarTab tahuns={tahuns} onError={setError} onNotice={setNotice} />
      )}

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
