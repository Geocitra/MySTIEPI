import type { UserRole } from '@mystiepi/shared';
import {
  ArrowLeft,
  Bell,
  ExternalLink,
  GraduationCap,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LECTURER_CLASS_NAV_ITEMS } from '../../config/lecturerClassNav';
import { getPortalNavForRole, STUDENT_NAV_GROUPS } from '../../config/portalNavigation';
import { STUDENT_CLASS_NAV_ITEMS } from '../../config/studentClassNav';
import { useAuth } from '../../context/AuthContext';
import { UserAvatar } from '../common/UserAvatar';
import { studentApi, type AnnouncementItem } from '../../lib/studentApi';
import { SidebarNavGroup } from './SidebarNavGroup';
import { SidebarQuickSearch } from './SidebarQuickSearch';

const ROLE_BADGE_MAP: Record<UserRole, { label: string; badgeClass: string }> = {
  mahasiswa: { label: 'PORTAL MAHASISWA', badgeClass: 'bg-[#1D4ED8] text-white' },
  peserta_umum: { label: 'PESERTA UMUM', badgeClass: 'bg-emerald-700 text-white' },
  dosen: { label: 'PORTAL DOSEN', badgeClass: 'bg-amber-600 text-white' },
  instruktur_asesor: { label: 'ASESOR & INSTRUKTUR', badgeClass: 'bg-violet-700 text-white' },
  admin_akademik: { label: 'ADMIN AKADEMIK', badgeClass: 'bg-[#18181B] text-white' },
  admin_academy: { label: 'ADMIN ACADEMY & LSP', badgeClass: 'bg-rose-700 text-white' },
};

export function PortalLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mystiepi_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [bellOpen, setBellOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pathname.startsWith('/dashboard/kelas/')) {
      setOpenGroupId(null);
      return;
    }
    const matched = STUDENT_NAV_GROUPS.find((g) =>
      g.children?.some((c) => (c.end ? pathname === c.to : pathname.startsWith(c.to)))
    );
    if (matched) {
      setOpenGroupId(matched.id);
    }
  }, [pathname]);

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mystiepi_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    setSidebarOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleDesktopSidebar();
      } else if (e.key === 'Escape') {
        setSidebarOpen(false);
        setBellOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    studentApi
      .listAnnouncements()
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setAnnouncements(res.data);
        }
      })
      .catch(() => {
        // Pengumuman bersifat opsional pada topbar
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const isExamMode = pathname.startsWith('/dashboard/exam/');
  const navItems = getPortalNavForRole(user.primary_role);
  const roleMeta = ROLE_BADGE_MAP[user.primary_role];
  const activeNav =
    navItems.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to))) ??
    navItems[0];
  const lecturerClassMatch = pathname.match(/^\/dashboard\/dosen\/kelas\/([^/]+)/);
  const activeLecturerKelasId =
    (user.primary_role === 'dosen' || user.primary_role === 'admin_akademik') &&
      lecturerClassMatch
      ? lecturerClassMatch[1]
      : null;
  const studentClassMatch = pathname.match(/^\/dashboard\/kelas\/([^/]+)/);
  const activeStudentKelasId =
    user.primary_role === 'mahasiswa' && studentClassMatch ? studentClassMatch[1] : null;

  const handleLogout = () => {
    void logout();
    navigate('/login', { replace: true });
  };

  if (isExamMode) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#18181B]">
        <header className="sticky top-0 z-30 bg-white border-b border-zinc-200 px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#18181B] text-white">
              <GraduationCap className="w-4 h-4" />
            </span>
            <div>
              <span className="font-display font-extrabold text-sm uppercase tracking-tight">
                MySTIEPI Exam Runner
              </span>
              <span className="hidden sm:inline-block ml-2 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                Mode Fokus Ujian
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline font-mono text-zinc-600">
              {user.nama_lengkap}
              {user.mahasiswaProfile?.nim ? ` (${user.mahasiswaProfile.nim})` : ''}
            </span>
            <Link
              to="/dashboard/krs"
              className="font-mono text-[11px] font-bold uppercase px-3 py-1.5 rounded-full border border-zinc-300 bg-white hover:bg-zinc-100"
            >
              Keluar Ruang Ujian
            </Link>
          </div>
        </header>
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="h-dvh overflow-hidden flex bg-[#F7F5F0] text-[#18181B]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Portal Sidebar */}
      <aside
        className={`print:hidden fixed lg:static inset-y-0 left-0 z-50 h-full shrink-0 bg-[#18181B] text-white flex flex-col justify-between transition-all duration-300 ease-in-out ${sidebarCollapsed ? 'w-72 lg:w-20' : 'w-72'
          } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Sidebar Brand */}
          <div
            className={`h-16 border-b border-white/10 flex items-center shrink-0 ${sidebarCollapsed ? 'px-4 lg:justify-center justify-between' : 'px-5 justify-between'
              }`}
          >
            <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
              <img
                src="/images/real/stiepi-logo.jpg"
                alt="Logo STIEPI"
                className="w-9 h-9 rounded-xl bg-white p-0.5 object-cover shrink-0"
              />
              <div className={`leading-tight ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <div className="font-display font-extrabold text-sm tracking-tight uppercase">
                  MySTIEPI LMS
                </div>
                <div className="font-mono text-[10px] text-zinc-400 uppercase tracking-widest">
                  Akademik &amp; Pelatihan Hub
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Tutup menu portal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Student / User Identity Summary */}
          <div
            className={`px-5 py-4 border-b border-white/10 flex items-center gap-3 ${sidebarCollapsed ? 'lg:hidden' : ''
              }`}
          >
            <UserAvatar
              name={user.nama_lengkap}
              avatarUrl={user.avatar_url}
              className="w-10 h-10 rounded-xl"
              textClassName="text-sm"
            />
            <div className="min-w-0 space-y-1">
              <span
                className={`inline-block font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${roleMeta.badgeClass}`}
              >
                {roleMeta.label}
              </span>
              <div className="font-display font-bold text-sm text-white truncate">
                {user.nama_lengkap}
              </div>
              <div className="font-mono text-[11px] text-zinc-400 truncate">
                {user.mahasiswaProfile?.nim
                  ? `NIM ${user.mahasiswaProfile.nim} • ${user.mahasiswaProfile.prodi?.namaProdi ?? 'STIEPI'}`
                  : user.dosenProfile?.nidn
                    ? `NIDN ${user.dosenProfile.nidn}`
                    : user.email}
              </div>
            </div>
          </div>

          {/* Sidebar Quick Search (Mahasiswa) */}
          {user.primary_role === 'mahasiswa' && (
            <SidebarQuickSearch
              collapsed={sidebarCollapsed}
              onExpandSidebar={() => setSidebarCollapsed(false)}
              onNavigate={() => setSidebarOpen(false)}
            />
          )}

          {/* Navigation Menu */}
          <nav className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4 space-y-1.5">
            {activeLecturerKelasId && (
              <div className="pb-3 mb-2 border-b border-white/10 space-y-1">
                <div
                  className={`px-3.5 pb-1 flex items-center justify-between ${sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">
                    Menu Kelas Aktif
                  </span>
                  <Link
                    to="/dashboard/dosen/kelas"
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400 hover:text-white"
                  >
                    <ArrowLeft className="w-3 h-3" /> Semua
                  </Link>
                </div>
                {LECTURER_CLASS_NAV_ITEMS.map((sub) => {
                  const SubIcon = sub.icon;
                  return (
                    <NavLink
                      key={sub.slug}
                      to={`/dashboard/dosen/kelas/${activeLecturerKelasId}/${sub.slug}`}
                      title={sidebarCollapsed ? sub.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
                        } ${isActive
                          ? 'bg-amber-500 text-[#18181B] font-bold shadow-sm'
                          : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <SubIcon className="w-4 h-4 shrink-0" />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                        {sub.label}
                      </span>
                    </NavLink>
                  );
                })}
              </div>
            )}

            {activeStudentKelasId && (
              <div className="pb-3 mb-2 border-b border-white/10 space-y-1">
                <div
                  className={`px-3.5 pb-1 flex items-center justify-between ${sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-300">
                    Menu Kelas Aktif
                  </span>
                  <Link
                    to="/dashboard/krs"
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400 hover:text-white"
                  >
                    <ArrowLeft className="w-3 h-3" /> Semua Kelas
                  </Link>
                </div>
                {STUDENT_CLASS_NAV_ITEMS.map((sub) => {
                  const SubIcon = sub.icon;
                  return (
                    <NavLink
                      key={sub.slug}
                      to={`/dashboard/kelas/${activeStudentKelasId}/${sub.slug}`}
                      title={sidebarCollapsed ? sub.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
                        } ${isActive
                          ? 'bg-[#1D4ED8] text-white font-bold shadow-sm'
                          : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <SubIcon className="w-4 h-4 shrink-0" />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                        {sub.label}
                      </span>
                    </NavLink>
                  );
                })}
              </div>
            )}

            {user.primary_role === 'mahasiswa'
              ? STUDENT_NAV_GROUPS.map((group) => (
                <SidebarNavGroup
                  key={group.id}
                  group={group}
                  collapsed={sidebarCollapsed}
                  isOpen={openGroupId === group.id}
                  onToggle={() =>
                    setOpenGroupId((prev) => (prev === group.id ? null : group.id))
                  }
                  onExpandSidebar={() => setSidebarCollapsed(false)}
                />
              ))
              : navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.to}
                    end={item.end}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
                      } ${isActive
                        ? 'bg-[#1D4ED8] text-white font-semibold shadow-sm'
                        : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      {item.label}
                    </span>
                  </NavLink>
                );
              })}
          </nav>
        </div>

        {/* Sidebar Footer Actions */}
        <div className="p-3 border-t border-white/10 space-y-1.5 shrink-0">
          <Link
            to="/"
            title={sidebarCollapsed ? 'Web Publik STIEPI' : undefined}
            className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition-colors ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
              }`}
          >
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Web Publik STIEPI</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title={sidebarCollapsed ? 'Keluar Portal' : undefined}
            className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-mono font-bold uppercase text-red-300 hover:bg-red-500/15 hover:text-red-200 transition-colors cursor-pointer ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
              }`}
          >
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Keluar Portal</span>
            <LogOut className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main Portal Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Portal Topbar */}
        <header className="print:hidden shrink-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 cursor-pointer"
              aria-label="Buka navigasi portal"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              className="hidden lg:inline-flex p-2 rounded-xl border border-zinc-300 bg-white hover:bg-[#F7F5F0] cursor-pointer transition-colors"
              aria-label={sidebarCollapsed ? 'Perluas sidebar (Ctrl+B)' : 'Ciutkan sidebar (Ctrl+B)'}
              title={sidebarCollapsed ? 'Perluas sidebar (Ctrl+B)' : 'Ciutkan sidebar (Ctrl+B)'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500 truncate">
                STIE Perbankan Indonesia // Portal Terpadu
              </div>
              <div className="font-display font-bold text-sm sm:text-base uppercase truncate">
                {activeNav?.label ?? 'Portal Akademik'}
              </div>
            </div>
          </div>

          <div ref={bellRef} className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setBellOpen((prev) => !prev)}
              aria-label="Pengumuman portal"
              className="relative p-2 rounded-full border border-zinc-300 bg-white hover:bg-[#F7F5F0] cursor-pointer"
            >
              <Bell className="w-4 h-4 text-zinc-700" />
              {announcements.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#1D4ED8]" />
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 top-12 w-80 max-w-[90vw] bg-white border border-zinc-200 rounded-2xl shadow-lg p-4 space-y-3 z-50">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase text-zinc-500">
                    Pengumuman Akademik
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">
                    {announcements.length} item
                  </span>
                </div>
                {announcements.length === 0 ? (
                  <p className="text-xs text-zinc-500">Belum ada pengumuman terbaru.</p>
                ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {announcements.slice(0, 5).map((a) => (
                      <div key={a.id} className="p-2.5 rounded-xl bg-[#F7F5F0] text-xs space-y-0.5">
                        <div className="font-bold text-[#18181B]">{a.judul}</div>
                        <p className="text-zinc-600 line-clamp-2">{a.konten}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Link
              to="/dashboard/profile"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-zinc-300 bg-[#F7F5F0] text-xs font-mono font-bold uppercase hover:bg-zinc-200 transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Profil</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-zinc-300 bg-white text-xs font-mono font-bold uppercase text-zinc-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
