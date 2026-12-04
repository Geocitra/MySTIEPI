import type { UserRole } from '@mystiepi/shared';
import {
  ArrowRight,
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
} from '../lib/lecturerApi';
import {
  studentApi,
  type KelasKuliahItem,
  type KrsEnrollmentItem,
  type LkamResult,
  type MyCertificateItem,
  type StudentOverviewResponse,
} from '../lib/studentApi';

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    badgeClass: string;
    summary: string;
    workspaceItems: Array<{ title: string; desc: string; to: string }>;
  }
> = {
  mahasiswa: {
    label: 'MAHASISWA TERDAFTAR',
    badgeClass: 'bg-[#1D4ED8] text-white',
    summary:
      'Akses LMS Perkuliahan, KRS, Tugas & Dispensasi, Ujian Online, serta jalur Pelatihan (Online/Offline) menuju Sertifikasi LSP.',
    workspaceItems: [
      {
        title: 'KRS & Kelas Perkuliahan LMS',
        desc: 'Ambil KRS, akses sesi hybrid, catat presensi, kumpul tugas, diskusi, dan AI kelas.',
        to: '/dashboard/krs',
      },
      {
        title: 'Pelatihan (Online/Offline) & LSP',
        desc: 'Selesaikan pelatihan prasyarat sebelum mendaftar uji sertifikasi LSP & Four Assets.',
        to: '/dashboard/academy',
      },
      {
        title: 'Transkrip LKAM & IPK',
        desc: 'Pantau IPK kumulatif, total SKS lulus, dan daftar nilai akhir mata kuliah.',
        to: '/dashboard/lkam',
      },
      {
        title: 'Profil & Pengajuan Ubah Data',
        desc: 'Lihat NIM, Prodi, status akademik, dan ajukan pembaruan data ke Admin Akademik.',
        to: '/dashboard/profile',
      },
    ],
  },
  peserta_umum: {
    label: 'PESERTA UMUM',
    badgeClass: 'bg-emerald-700 text-white',
    summary:
      'Akun peserta umum untuk informasi layanan kampus, verifikasi sertifikat, dan rujukan ke portal pelatihan/sertifikasi umum.',
    workspaceItems: [
      {
        title: 'Profil Akun',
        desc: 'Kelola informasi akun dan lihat status keanggotaan peserta umum.',
        to: '/dashboard/profile',
      },
      {
        title: 'Portal Pelatihan & LSP',
        desc: 'Lihat informasi program pelatihan & sertifikasi yang tersedia.',
        to: '/lsp',
      },
      {
        title: 'Layanan PPID & Pengaduan',
        desc: 'Ajukan pertanyaan resmi atau lacak tiket layanan kampus.',
        to: '/ppid',
      },
    ],
  },
  dosen: {
    label: 'DOSEN PENGAJAR',
    badgeClass: 'bg-amber-600 text-white',
    summary:
      'Workspace pengajaran untuk materi RBV, sesi kuliah hybrid, koreksi tugas, approval dispensasi, dan finalisasi nilai.',
    workspaceItems: [
      {
        title: 'Kelola Kelas & Nilai Mahasiswa',
        desc: 'Buat sesi kuliah, upload RBV, koreksi tugas, review dispensasi, dan finalisasi nilai.',
        to: '/dashboard/dosen/kelas',
      },
      {
        title: 'Perwalian PA & Persetujuan KRS',
        desc: 'Pantau mahasiswa bimbingan akademik Anda dan setujui pengambilan KRS.',
        to: '/dashboard/dosen/perwalian',
      },
      {
        title: 'Profil & NIDN Dosen',
        desc: 'Lihat NIDN, program studi homebase, dan status asesor kompetensi.',
        to: '/dashboard/profile',
      },
      {
        title: 'Informasi Akademik',
        desc: 'Lihat kurikulum prodi dan kalender akademik kampus.',
        to: '/academics',
      },
    ],
  },
  instruktur_asesor: {
    label: 'INSTRUKTUR & ASESOR LSP',
    badgeClass: 'bg-violet-700 text-white',
    summary:
      'Workspace pelatihan Online/Offline (pencatatan kehadiran peserta) dan review portofolio asesmen BNSP.',
    workspaceItems: [
      {
        title: 'Kehadiran Pelatihan & Review Asesor',
        desc: 'Catat kehadiran peserta pelatihan Online/Offline dan review ujian sertifikasi LSP.',
        to: '/dashboard/asesor',
      },
      {
        title: 'Profil Instruktur / Asesor',
        desc: 'Lihat detail akun dan spesialisasi sertifikasi Anda.',
        to: '/dashboard/profile',
      },
      {
        title: 'Katalog Skema Pelatihan & LSP',
        desc: 'Pantau skema pelatihan dan sertifikasi yang dipublikasikan.',
        to: '/lsp',
      },
    ],
  },
  admin_akademik: {
    label: 'ADMIN AKADEMIK',
    badgeClass: 'bg-[#18181B] text-white',
    summary:
      'Pusat operasional master data akademik, seleksi & konversi NIM PMB, review pengajuan perubahan data mahasiswa, dan PPID.',
    workspaceItems: [
      {
        title: 'Panel Admin Akademik & PMB',
        desc: 'Kelola Prodi, Tahun Akademik, MK, Kelas, Users, PMB, PPID, Ubah Data & CMS.',
        to: '/dashboard/admin/akademik',
      },
      {
        title: 'Manajemen Pelatihan & LSP',
        desc: 'Tinjau atau kelola skema Lembaga Pelatihan & Sertifikasi LSP.',
        to: '/dashboard/admin/academy',
      },
      {
        title: 'Profil Administrator',
        desc: 'Lihat informasi akun admin akademik aktif.',
        to: '/dashboard/profile',
      },
    ],
  },
  admin_academy: {
    label: 'ADMIN ACADEMY & LSP',
    badgeClass: 'bg-rose-700 text-white',
    summary:
      'Manajemen skema Lembaga Pelatihan (Online/Offline), prasyarat menuju Sertifikasi LSP, dan integrasi portal eksternal.',
    workspaceItems: [
      {
        title: 'Manajemen Pelatihan & LSP',
        desc: 'Buat skema Pelatihan Online/Offline, atur prasyarat LSP, publish, & revoke sertifikat.',
        to: '/dashboard/admin/academy',
      },
      {
        title: 'Kehadiran Pelatihan & Review Asesor',
        desc: 'Pantau peserta pelatihan dan hasil asesmen BNSP.',
        to: '/dashboard/asesor',
      },
      {
        title: 'Profil Admin Academy',
        desc: 'Lihat informasi akun pengelola STIEPI Academy & LSP.',
        to: '/dashboard/profile',
      },
    ],
  },
};

export function DashboardPage() {
  const { user } = useAuth();
  const [krsList, setKrsList] = useState<KrsEnrollmentItem[]>([]);
  const [lkam, setLkam] = useState<LkamResult | null>(null);
  const [overview, setOverview] = useState<StudentOverviewResponse | null>(null);
  const [dosenClasses, setDosenClasses] = useState<KelasKuliahItem[]>([]);
  const [adminOverview, setAdminOverview] = useState<AdminOverviewResponse | null>(null);
  const [academyOverview, setAcademyOverview] = useState<AcademyOverviewResponse | null>(null);
  const [myTickets, setMyTickets] = useState<MyTicketItem[]>([]);
  const [myTransactions, setMyTransactions] = useState<MyTransactionItem[]>([]);
  const [activePayment, setActivePayment] = useState<PaymentModalData | null>(null);
  const [myCertificates, setMyCertificates] = useState<MyCertificateItem[]>([]);
  const [myPmbApps, setMyPmbApps] = useState<MyPmbApplicationItem[]>([]);
  const [pmbNotice, setPmbNotice] = useState<string | null>(null);
  const [assessorSkemas, setAssessorSkemas] = useState<AssessorSkemaItem[]>([]);
  const [assessorOverview, setAssessorOverview] = useState<AssessorOverviewResponse | null>(null);

  const refreshTransactions = useCallback(async () => {
    try {
      const txRes = await portalUserApi.listMyTransactions();
      setMyTransactions(txRes.data);
    } catch {
      // Abaikan jika gagal refresh
    }
  }, []);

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
      lecturerApi
        .listKelas()
        .then((res) => {
          if (!active || !Array.isArray(res.data)) return;
          const dosenId = user.dosenProfile?.id;
          setDosenClasses(
            dosenId ? res.data.filter((k) => k.dosen?.id === dosenId) : res.data
          );
        })
        .catch(() => {});
    } else if (user.primary_role === 'admin_akademik') {
      adminApi
        .getAdminOverview()
        .then((res) => {
          if (active && res.data) setAdminOverview(res.data);
        })
        .catch(() => {});
    } else if (user.primary_role === 'admin_academy') {
      adminApi
        .getAcademyOverview()
        .then((res) => {
          if (active && res.data) setAcademyOverview(res.data);
        })
        .catch(() => {});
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
  const pendingTxCount = myTransactions.filter((t) => t.status === 'pending').length;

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
                  to="/dashboard/krs"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D4ED8] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-blue-700"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Ruang Kelas &amp; KRS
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

      {/* Flat Architectural Metric Strip (untuk Non-Mahasiswa; Mahasiswa langsung menampilkan Perkembangan Akademik) */}
      {user.primary_role !== 'mahasiswa' && (
        <div className="bg-white border-b border-zinc-200">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
            <div className="px-6 py-5 space-y-1">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-zinc-500">
                <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" /> Status Akun
              </div>
              <div className="font-display font-bold text-lg text-[#18181B]">
                {user.is_active ? 'Aktif Terverifikasi' : 'Non-Aktif'}
              </div>
              <p className="text-xs text-zinc-500">{user.email}</p>
            </div>

            <div className="px-6 py-5 space-y-1">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-zinc-500">
                <GraduationCap className="w-4 h-4 text-[#1D4ED8]" /> Unit / Program Studi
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
                <Award className="w-4 h-4 text-[#1D4ED8]" /> Status Layanan Portal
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
                  to="/dashboard/academy"
                  className="px-3.5 py-1.5 rounded-full bg-amber-800 text-white font-mono text-[10px] font-bold uppercase shrink-0"
                >
                  Cek Program Saya
                </Link>
              </div>
            )}
            {user.primary_role === 'mahasiswa' &&
              overview &&
              overview.upcoming_tasks.length > 0 && (
                <div className="border-l-4 border-[#1D4ED8] bg-blue-50/80 px-4 py-3 flex items-center justify-between gap-3 text-xs text-blue-950">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
                      Deadline Terdekat
                    </div>
                    <div className="font-semibold mt-0.5">
                      {overview.upcoming_tasks.length} tugas kuliah menanti pengumpulan.
                    </div>
                  </div>
                  <Link
                    to="/dashboard/krs"
                    className="px-3.5 py-1.5 rounded-full bg-[#1D4ED8] text-white font-mono text-[10px] font-bold uppercase shrink-0"
                  >
                    Buka Kelas
                  </Link>
                </div>
              )}
          </div>
        )}

      {user.primary_role === 'peserta_umum' && (
        <div className="space-y-4">
          {myPmbApps.length > 0 && (
            <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-xs font-bold uppercase text-zinc-500">
                  Status Pendaftaran PMB Saya ({myPmbApps.length})
                </div>
                <Link
                  to="/pmb"
                  className="font-mono text-[11px] font-bold uppercase text-[#1D4ED8] hover:underline"
                >
                  Portal PMB →
                </Link>
              </div>
              {pmbNotice && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
                  {pmbNotice}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {myPmbApps.map((pmb) => (
                  <div key={pmb.id} className="p-3 rounded-xl bg-[#F7F5F0] text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                      <span>{pmb.noPendaftaran}</span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-zinc-300 uppercase">
                        {pmb.status}
                      </span>
                    </div>
                    <div className="font-bold text-[#18181B]">
                      {pmb.prodiPilihan1.jenjang} {pmb.prodiPilihan1.namaProdi}
                    </div>
                    <div className="text-zinc-500">
                      {pmb.period.namaGelombang}
                      {pmb.cbtScore !== null && pmb.cbtScore !== undefined
                        ? ` • Skor CBT: ${pmb.cbtScore}`
                        : ''}
                    </div>
                    {pmb.catatanSeleksi && (
                      <div className="text-[11px] text-zinc-700">
                        Catatan: {pmb.catatanSeleksi}
                      </div>
                    )}
                    {pmb.status === 'passed' && Number(pmb.period.biayaDaftarUlang ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          void portalUserApi
                            .checkoutPmbReRegistration(pmb.id)
                            .then((res) => {
                              setPmbNotice(
                                res.data.transaction
                                  ? `Tagihan daftar ulang dibuat: ${res.data.transaction.orderId} (Rp ${Number(res.data.transaction.amount).toLocaleString('id-ID')})`
                                  : 'Daftar ulang selesai.'
                              );
                              return portalUserApi.listMyPmb();
                            })
                            .then((r) => setMyPmbApps(r.data))
                            .catch(() => {});
                        }}
                        className="mt-1 px-3 py-1.5 rounded-full bg-[#1D4ED8] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        Bayar Daftar Ulang (Rp{' '}
                        {Number(pmb.period.biayaDaftarUlang).toLocaleString('id-ID')})
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-xs font-bold uppercase text-zinc-500">
                  Tiket PPID Saya ({myTickets.length})
                </div>
                <Link
                  to="/ppid"
                  className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8] hover:underline"
                >
                  Buat Tiket →
                </Link>
              </div>
              {myTickets.length === 0 ? (
                <p className="text-xs text-zinc-500">Belum ada tiket layanan PPID.</p>
              ) : (
                <div className="space-y-1.5">
                  {myTickets.slice(0, 3).map((t) => (
                    <div key={t.id} className="p-2.5 rounded-xl bg-[#F7F5F0] text-xs">
                      <div className="font-mono text-[10px] font-bold text-[#1D4ED8]">
                        {t.ticketNumber} • {t.status.toUpperCase()}
                      </div>
                      <div className="font-medium truncate">{t.subjek}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
              <div className="font-mono text-xs font-bold uppercase text-zinc-500">
                Riwayat Transaksi ({myTransactions.length})
              </div>
              {myTransactions.length === 0 ? (
                <p className="text-xs text-zinc-500">Belum ada riwayat transaksi pembayaran.</p>
              ) : (
                <div className="space-y-1.5">
                  {myTransactions.slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="p-2.5 rounded-xl bg-[#F7F5F0] text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-mono text-[10px] font-bold">
                          {tx.orderId} • {tx.status.toUpperCase()}
                        </div>
                        <div className="text-zinc-600">
                          Rp {Number(tx.amount).toLocaleString('id-ID')}
                        </div>
                      </div>
                      {tx.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() =>
                            setActivePayment({
                              transactionId: tx.id,
                              orderId: tx.orderId,
                              itemName: `Tagihan ${tx.itemType}`,
                              amount: tx.amount,
                              redirectUrl: tx.midtransPayloadJson?.redirect_url,
                            })
                          }
                          className="px-3 py-1 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0"
                        >
                          Bayar
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
              <div className="font-mono text-xs font-bold uppercase text-zinc-500">
                Sertifikat Saya ({myCertificates.length})
              </div>
              {myCertificates.length === 0 ? (
                <p className="text-xs text-zinc-500">Belum ada sertifikat diterbitkan.</p>
              ) : (
                <div className="space-y-1.5">
                  {myCertificates.slice(0, 3).map((c) => (
                    <Link
                      key={c.id}
                      to={`/verify/${c.verificationToken}`}
                      className="block p-2.5 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 text-xs"
                    >
                      <div className="font-mono text-[10px] font-bold text-emerald-700">
                        {c.nomorSertifikat}
                      </div>
                      <div className="font-medium truncate">{c.skema.namaSkema}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {user.primary_role === 'instruktur_asesor' && assessorOverview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-5">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Skema Tugas
            </div>
            <div className="font-display font-extrabold text-3xl text-[#18181B] mt-1">
              {assessorOverview.assigned_skemas}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-2xl p-5">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Program Pelatihan
            </div>
            <div className="font-display font-extrabold text-3xl text-[#1D4ED8] mt-1">
              {assessorOverview.training_skemas}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-2xl p-5">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Antrean Pra-Asesmen
            </div>
            <div className="font-display font-extrabold text-3xl text-amber-700 mt-1">
              {assessorOverview.pending_pra_asesmen}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-2xl p-5">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Antrean Review UJK
            </div>
            <div className="font-display font-extrabold text-3xl text-emerald-700 mt-1">
              {assessorOverview.pending_uji_reviews}
            </div>
          </div>
        </div>
      )}

      {user.primary_role === 'instruktur_asesor' && assessorSkemas.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-sm uppercase">
              Skema Pelatihan &amp; LSP Aktif ({assessorSkemas.length})
            </h2>
            <Link
              to="/dashboard/asesor"
              className="font-mono text-xs font-bold uppercase text-[#1D4ED8] hover:underline"
            >
              Buka Workspace Asesor →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {assessorSkemas.slice(0, 6).map((s) => (
              <Link
                key={s.id}
                to="/dashboard/asesor"
                className="p-3 rounded-xl bg-[#F7F5F0] hover:bg-zinc-200/70 text-xs space-y-1"
              >
                <div className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
                  {s.programKind} • {s.deliveryMode}
                </div>
                <div className="font-bold text-[#18181B] truncate">{s.namaSkema}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {user.primary_role === 'admin_akademik' && adminOverview && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-lg uppercase">
              Radar Antrean Biro Akademik
            </h2>
            {adminOverview.active_tahun_akademik && (
              <span className="font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                Semester Aktif: {adminOverview.active_tahun_akademik.nama}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/dashboard/admin/akademik?tab=pmb"
              className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#1D4ED8] transition-colors"
            >
              <div className="font-mono text-[11px] uppercase text-zinc-500">PMB Menunggu</div>
              <div className="font-display font-extrabold text-2xl text-[#1D4ED8] mt-1">
                {adminOverview.pmb_pending_count}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Seleksi &amp; Konversi NIM →</div>
            </Link>
            <Link
              to="/dashboard/admin/akademik?tab=layanan"
              className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#1D4ED8] transition-colors"
            >
              <div className="font-mono text-[11px] uppercase text-zinc-500">Tiket PPID Open</div>
              <div className="font-display font-extrabold text-2xl text-amber-600 mt-1">
                {adminOverview.tickets_open_count}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Balas Layanan Publik →</div>
            </Link>
            <Link
              to="/dashboard/admin/akademik?tab=layanan"
              className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#1D4ED8] transition-colors"
            >
              <div className="font-mono text-[11px] uppercase text-zinc-500">Ubah Data Pending</div>
              <div className="font-display font-extrabold text-2xl text-rose-700 mt-1">
                {adminOverview.data_change_pending_count}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Review Berkas Mahasiswa →</div>
            </Link>
            <Link
              to="/dashboard/admin/akademik?tab=kontrol"
              className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-[#1D4ED8] transition-colors"
            >
              <div className="font-mono text-[11px] uppercase text-zinc-500">Kelas Aktif</div>
              <div className="font-display font-extrabold text-2xl text-[#18181B] mt-1">
                {adminOverview.active_kelas_count}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Monitor BAP &amp; Nilai →</div>
            </Link>
          </div>
        </div>
      )}

      {user.primary_role === 'dosen' && dosenClasses.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-amber-600" />
              <h2 className="font-display font-extrabold text-lg uppercase">
                Kelas Pengajaran Diampu
              </h2>
            </div>
            <Link
              to="/dashboard/dosen/kelas"
              className="font-mono text-xs font-bold uppercase text-[#1D4ED8] hover:underline"
            >
              Kelola Semua Kelas →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {dosenClasses.map((k) => (
              <Link
                key={k.id}
                to={`/dashboard/dosen/kelas/${k.id}`}
                className="group bg-white border border-zinc-200 rounded-2xl p-5 hover:border-amber-600 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700">
                      {k.mataKuliah.kodeMk}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {k.mataKuliah.sks} SKS • {k.namaKelas}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#18181B] group-hover:text-amber-700">
                    {k.mataKuliah.namaMk}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Peserta: {k._count?.enrollments ?? 0} / {k.kuota} mahasiswa
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-zinc-100 font-mono text-[11px] font-bold uppercase text-[#18181B] group-hover:text-amber-700">
                  <span>Kelola Sesi, Tugas &amp; Nilai</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}



      {user.primary_role === 'admin_academy' && academyOverview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-5">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Skema Published
            </div>
            <div className="font-display font-extrabold text-3xl text-[#18181B] mt-1">
              {academyOverview.published_skemas} / {academyOverview.total_skemas}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-2xl p-5">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Peserta Aktif
            </div>
            <div className="font-display font-extrabold text-3xl text-[#1D4ED8] mt-1">
              {academyOverview.active_enrollments}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-2xl p-5">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Antrean Review Asesor
            </div>
            <div className="font-display font-extrabold text-3xl text-amber-700 mt-1">
              {academyOverview.pending_assessor_reviews}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-2xl p-5">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
              Sertifikat Aktif
            </div>
            <div className="font-display font-extrabold text-3xl text-emerald-700 mt-1">
              {academyOverview.active_certificates}
            </div>
          </div>
        </div>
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
                {user.primary_role === 'admin_akademik' || user.primary_role === 'admin_academy' ? (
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
