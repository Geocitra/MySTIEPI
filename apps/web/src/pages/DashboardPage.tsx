import {
  Award,
  BookOpen,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PaymentModal, type PaymentModalData } from '../components/billing/PaymentModal';
import { ROLE_META } from '../components/dashboard/dashboardConfig';
import { DosenBerandaView } from '../components/dashboard/DosenBerandaView';
import { PesertaUmumDashboardSection } from '../components/dashboard/PesertaUmumDashboardSection';
import { StaffAdminDashboardSection } from '../components/dashboard/StaffAdminDashboardSection';
import { StudentBerandaView } from '../components/dashboard/StudentBerandaView';
import { EditorialHeroBanner } from '../components/portal/EditorialHeroBanner';
import { useAuth } from '../context/AuthContext';
import { adminApi, type AcademyOverviewResponse, type AdminOverviewResponse } from '../lib/adminApi';
import {
  portalUserApi,
  type MyPmbApplicationItem,
  type MyTicketItem,
  type MyTransactionItem,
} from '../lib/api';
import {
  lecturerApi,
  type AssessorOverviewResponse,
  type AssessorSkemaItem,
  type DosenOverviewResponse,
} from '../lib/lecturerApi';
import {
  studentApi,
  type KelasKuliahItem,
  type KrsEnrollmentItem,
  type LkamResult,
  type MyCertificateItem,
  type StudentOverviewResponse,
} from '../lib/studentApi';

export function DashboardPage() {
  const { user } = useAuth();
  const [krsList, setKrsList] = useState<KrsEnrollmentItem[]>([]);
  const [lkam, setLkam] = useState<LkamResult | null>(null);
  const [overview, setOverview] = useState<StudentOverviewResponse | null>(null);
  const [dosenOverview, setDosenOverview] = useState<DosenOverviewResponse | null>(null);
  const [dosenClasses, setDosenClasses] = useState<KelasKuliahItem[]>([]);
  const [adminOverview, setAdminOverview] = useState<AdminOverviewResponse | null>(null);
  const [academyOverview, setAcademyOverview] = useState<AcademyOverviewResponse | null>(null);
  const [myTickets, setMyTickets] = useState<MyTicketItem[]>([]);
  const [myTransactions, setMyTransactions] = useState<MyTransactionItem[]>([]);
  const [activePayment, setActivePayment] = useState<PaymentModalData | null>(null);
  const [myCertificates, setMyCertificates] = useState<MyCertificateItem[]>([]);
  const [myPmbApps, setMyPmbApps] = useState<MyPmbApplicationItem[]>([]);
  const [pmbNotice, setPmbNotice] = useState<string | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [assessorSkemas, setAssessorSkemas] = useState<AssessorSkemaItem[]>([]);
  const [assessorOverview, setAssessorOverview] = useState<AssessorOverviewResponse | null>(null);

  const refreshTransactions = useCallback(async () => {
    try {
      const txRes = await portalUserApi.listMyTransactions();
      setMyTransactions(txRes.data);
      if (user?.primary_role === 'peserta_umum') {
        const pmbRes = await portalUserApi.listMyPmb();
        setMyPmbApps(pmbRes.data);
      }
    } catch {
      // Abaikan jika gagal refresh
    }
  }, [user?.primary_role]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    if (user.primary_role === 'mahasiswa') {
      Promise.allSettled([
        studentApi.getMyKrs(),
        studentApi.getMyLkam(),
        studentApi.getStudentOverview(),
        portalUserApi.listMyTransactions(),
      ]).then(([krsRes, lkamRes, ovRes, txRes]) => {
        if (!active) return;
        if (krsRes.status === 'fulfilled' && Array.isArray(krsRes.value.data)) {
          setKrsList(krsRes.value.data);
        }
        if (lkamRes.status === 'fulfilled' && lkamRes.value.data) {
          setLkam(lkamRes.value.data);
        }
        if (ovRes.status === 'fulfilled' && ovRes.value.data) {
          setOverview(ovRes.value.data);
        }
        if (txRes.status === 'fulfilled' && Array.isArray(txRes.value.data)) {
          setMyTransactions(txRes.value.data);
        }
      });
    } else if (user.primary_role === 'dosen') {
      Promise.allSettled([lecturerApi.getDosenOverview(), lecturerApi.listKelas()]).then(
        ([ovRes, klsRes]) => {
          if (!active) return;
          if (ovRes.status === 'fulfilled' && ovRes.value.data) {
            setDosenOverview(ovRes.value.data);
          }
          if (klsRes.status === 'fulfilled' && Array.isArray(klsRes.value.data)) {
            const dosenId = user.dosenProfile?.id;
            setDosenClasses(
              dosenId ? klsRes.value.data.filter((k) => k.dosen?.id === dosenId) : klsRes.value.data
            );
          }
        }
      );
    } else if (
      user.primary_role === 'admin_akademik' ||
      user.primary_role === 'admin_keuangan' ||
      user.primary_role === 'admin_kemahasiswaan' ||
      user.primary_role === 'super_admin'
    ) {
      adminApi
        .getAdminOverview()
        .then((res) => {
          if (active && res.data) setAdminOverview(res.data);
        })
        .catch((err) => {
          if (active) {
            setDashboardError(
              err instanceof Error ? err.message : 'Gagal memuat ringkasan operasional biro'
            );
          }
        });
    } else if (user.primary_role === 'admin_academy') {
      adminApi
        .getAcademyOverview()
        .then((res) => {
          if (active && res.data) setAcademyOverview(res.data);
        })
        .catch((err) => {
          if (active) {
            setDashboardError(
              err instanceof Error ? err.message : 'Gagal memuat ringkasan Academy & LSP'
            );
          }
        });
    } else if (user.primary_role === 'peserta_umum') {
      Promise.allSettled([
        portalUserApi.listMyTickets(),
        portalUserApi.listMyTransactions(),
        studentApi.listMyCertificates(),
        portalUserApi.listMyPmb(),
      ]).then(([tRes, txRes, certRes, pmbRes]) => {
        if (!active) return;
        if (tRes.status === 'fulfilled' && Array.isArray(tRes.value.data)) {
          setMyTickets(tRes.value.data);
        }
        if (txRes.status === 'fulfilled' && Array.isArray(txRes.value.data)) {
          setMyTransactions(txRes.value.data);
        }
        if (certRes.status === 'fulfilled' && Array.isArray(certRes.value.data)) {
          setMyCertificates(certRes.value.data);
        }
        if (pmbRes.status === 'fulfilled' && Array.isArray(pmbRes.value.data)) {
          setMyPmbApps(pmbRes.value.data);
        }
      });
    } else if (user.primary_role === 'instruktur_asesor') {
      Promise.allSettled([
        lecturerApi.listMyAssessorSkemas(),
        lecturerApi.getAssessorOverview(),
      ]).then(([skRes, ovRes]) => {
        if (!active) return;
        if (skRes.status === 'fulfilled' && Array.isArray(skRes.value.data)) {
          setAssessorSkemas(skRes.value.data);
        }
        if (ovRes.status === 'fulfilled' && ovRes.value.data) {
          setAssessorOverview(ovRes.value.data);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const meta = ROLE_META[user.primary_role] ?? ROLE_META.peserta_umum;
  const pendingTransactions = myTransactions.filter((t) => t.status === 'pending');
  const pendingTxCount = pendingTransactions.length;
  const hasPendingTuition = pendingTransactions.some((t) => t.itemType === 'TUITION');

  return (
    <div className="pb-12">
      <EditorialHeroBanner
        name={`Selamat Datang, ${user.nama_lengkap}`}
        avatarUrl={user.avatar_url}
        roleLabel={meta.label}
        identityTag={
          user.mahasiswaProfile?.nim
            ? `NIM: ${user.mahasiswaProfile.nim}`
            : user.dosenProfile?.nidn
              ? `NIDN: ${user.dosenProfile.nidn}`
              : null
        }
        verified={user.is_active}
        subtitle={meta.summary}
        actions={
          <>
            {user.primary_role === 'mahasiswa' && (
              <>
                <Link
                  to={krsList.some((k) => k.status === 'approved') ? '/elearning' : '/dashboard/krs'}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-red-700"
                >
                  <BookOpen className="w-3.5 h-3.5" />{' '}
                  {krsList.some((k) => k.status === 'approved')
                    ? 'Masuk Ruang LMS'
                    : 'Registrasi KRS'}
                </Link>
                <Link
                  to="/dashboard/ktpu"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-400 bg-white text-[#18181B] font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-100"
                >
                  <CreditCard className="w-3.5 h-3.5" /> e-KTM &amp; KTPU
                </Link>
              </>
            )}
            <Link
              to="/dashboard/profile"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-800"
            >
              <UserCheck className="w-3.5 h-3.5" /> Profil Saya
            </Link>
          </>
        }
      />

      {dashboardError && (
        <div className="max-w-6xl mx-auto px-6 pt-4">
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
            {dashboardError}
          </div>
        </div>
      )}

      {/* Flat Architectural Metric Strip (untuk Non-Mahasiswa; Mahasiswa langsung menampilkan Perkembangan Akademik) */}
      {user.primary_role !== 'mahasiswa' && (
        <div className="bg-white border-b border-zinc-200">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
            <div className="px-6 py-5 space-y-1">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-zinc-500">
                <ShieldCheck className="w-4 h-4 text-[#DC171F]" /> Status Akun
              </div>
              <div className="font-display font-bold text-lg text-[#18181B]">
                {user.is_active ? 'Aktif Terverifikasi' : 'Non-Aktif'}
              </div>
              <p className="text-xs text-zinc-500">{user.email}</p>
            </div>

            <div className="px-6 py-5 space-y-1">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-zinc-500">
                <GraduationCap className="w-4 h-4 text-[#DC171F]" /> Unit / Program Studi
              </div>
              <div className="font-display font-bold text-lg text-[#18181B]">
                {user.dosenProfile?.prodi?.namaProdi ??
                  user.publicParticipantProfile?.instansi ??
                  'STIE Perbankan Indonesia'}
              </div>
              <p className="text-xs text-zinc-500">
                {user.dosenProfile?.jabatanAkademik ?? 'Portal Resmi MySTIEPI'}
              </p>
            </div>

            <div className="px-6 py-5 space-y-1">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-zinc-500">
                <Award className="w-4 h-4 text-[#DC171F]" /> Status Layanan Portal
              </div>
              <div className="font-display font-bold text-lg text-[#18181B]">
                {user.primary_role === 'dosen'
                  ? `${dosenClasses.length} Kelas Diampu`
                  : 'Seluruh Modul Operasional Aktif'}
              </div>
              <p className="text-xs text-zinc-500">
                LMS Akademik, Pelatihan Online/Offline, Asesmen LSP &amp; Layanan PPID aktif.
              </p>
            </div>
          </div>
        </div>
      )}

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
      {user.primary_role === 'mahasiswa' && (
        <StudentBerandaView
          user={user}
          krsList={krsList}
          lkam={lkam}
          overview={overview}
          myTransactions={myTransactions}
          onOpenPayment={setActivePayment}
        />
      )}

        {/* Socio-Engineering Priority Nudges */}
        {(pendingTxCount > 0 ||
          (user.primary_role === 'mahasiswa' &&
            overview &&
            overview.upcoming_tasks.length > 0)) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingTxCount > 0 && (
              <div className="border-l-4 border-amber-600 bg-amber-50/80 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-950">
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase text-amber-700">
                    Perlu Tindakan
                  </div>
                  <div className="font-semibold mt-0.5">
                    Anda memiliki {pendingTxCount} tagihan pembayaran berstatus pending.
                  </div>
                </div>
                <Link
                  to={hasPendingTuition ? '/dashboard/billing' : '/dashboard/academy'}
                  className="px-3.5 py-1.5 rounded-full bg-amber-800 text-white font-mono text-[10px] font-bold uppercase shrink-0"
                >
                  {hasPendingTuition ? 'Cek & Bayar Billing' : 'Cek Program Saya'}
                </Link>
              </div>
            )}
            {user.primary_role === 'mahasiswa' &&
              overview &&
              overview.upcoming_tasks.length > 0 && (
                <div className="border-l-4 border-[#DC171F] bg-red-50/80 px-4 py-3 flex items-center justify-between gap-3 text-xs text-red-950">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                      Deadline Terdekat
                    </div>
                    <div className="font-semibold mt-0.5">
                      {overview.upcoming_tasks.length} tugas kuliah menanti pengumpulan.
                    </div>
                  </div>
                  <Link
                    to={
                      overview.upcoming_tasks[0]
                        ? `/elearning/kelas/${overview.upcoming_tasks[0].kelas_id}/tugas`
                        : '/elearning'
                    }
                    className="px-3.5 py-1.5 rounded-full bg-[#DC171F] text-white font-mono text-[10px] font-bold uppercase shrink-0"
                  >
                    Buka Tugas
                  </Link>
                </div>
              )}
          </div>
        )}

      {user.primary_role === 'peserta_umum' && (
        <PesertaUmumDashboardSection
          myPmbApps={myPmbApps}
          pmbNotice={pmbNotice}
          myTickets={myTickets}
          myTransactions={myTransactions}
          myCertificates={myCertificates}
          onSetPmbNotice={setPmbNotice}
          onSetMyPmbApps={setMyPmbApps}
          onOpenPayment={setActivePayment}
        />
      )}

      <StaffAdminDashboardSection
        role={user.primary_role}
        assessorOverview={assessorOverview}
        assessorSkemas={assessorSkemas}
        adminOverview={adminOverview}
        academyOverview={academyOverview}
      />

      {user.primary_role === 'dosen' && (
        <DosenBerandaView overview={dosenOverview} fallbackClasses={dosenClasses} />
      )}

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#18181B]" />
          <h2 className="font-display font-extrabold text-lg uppercase">Akses Cepat Workspace</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {meta.workspaceItems.map((item) => (
            <Link
              key={item.title}
              to={item.to}
              className="group bg-white border border-zinc-200 rounded-2xl p-5 hover:border-[#18181B] transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#18181B] group-hover:underline">
                  {item.title}
                </h3>
                {user.primary_role === 'admin_akademik' ||
                user.primary_role === 'admin_keuangan' ||
                user.primary_role === 'admin_kemahasiswaan' ||
                user.primary_role === 'super_admin' ||
                user.primary_role === 'admin_academy' ? (
                  <Users className="w-4 h-4 text-zinc-400" />
                ) : (
                  <ClipboardCheck className="w-4 h-4 text-zinc-400" />
                )}
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
            </Link>
          ))}
        </div>
      </div>
      </section>
      <PaymentModal
        payment={activePayment}
        onClose={() => setActivePayment(null)}
        onSettled={refreshTransactions}
      />
    </div>
  );
}
