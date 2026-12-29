import { ArrowLeft, BookOpen, ChevronDown, HelpCircle, LayoutGrid, Library, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { hasAnyRole, ROLE_GROUPS } from '@mystiepi/shared';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { LECTURER_CLASS_NAV_ITEMS } from '../../config/lecturerClassNav';
import { STUDENT_CLASS_NAV_ITEMS } from '../../config/studentClassNav';
import { resolveWalkthroughForRoute } from '../../config/walkthroughRegistry';
import { useAuth } from '../../context/AuthContext';
import { lecturerApi } from '../../lib/lecturerApi';
import { studentApi, type KelasKuliahItem, type KrsEnrollmentItem } from '../../lib/studentApi';
import { UserAvatar } from '../common/UserAvatar';
import { BookPageTransitionOverlay } from '../ui/BookPageTransitionOverlay';
import { GuidedWalkthrough } from '../ui/GuidedWalkthrough';

export type ElearningFontScale = 'sm' | 'base' | 'lg';

export interface ElearningShellContext {
  fontScale: ElearningFontScale;
  studentEnrollments: KrsEnrollmentItem[];
  lecturerClasses: KelasKuliahItem[];
}

export function useElearningShellContext(): ElearningShellContext | undefined {
  return useOutletContext<ElearningShellContext | undefined>();
}

const FONT_SIZE_CLASS: Record<ElearningFontScale, string> = {
  sm: 'text-[13px]',
  base: 'text-sm',
  lg: 'text-[16px]',
};

export function ElearningLayout() {
  const { user, logout } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [courseMenuOpen, setCourseMenuOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const activeGuide = user ? resolveWalkthroughForRoute(pathname, search, user.primary_role) : null;
  const [studentEnrollments, setStudentEnrollments] = useState<KrsEnrollmentItem[]>([]);
  const [lecturerClasses, setLecturerClasses] = useState<KelasKuliahItem[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mystiepi_elearning_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [fontScale, setFontScale] = useState<ElearningFontScale>(() => {
    try {
      const saved = localStorage.getItem('mystiepi_elearning_font');
      return saved === 'sm' || saved === 'base' || saved === 'lg' ? saved : 'sm';
    } catch {
      return 'sm';
    }
  });

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mystiepi_elearning_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  useEffect(() => {
    setMobileDrawerOpen(false);
    setCourseMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
        setCourseMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    if (user.primary_role === 'mahasiswa') {
      studentApi
        .getMyKrs()
        .then((res) => {
          if (active) {
            setStudentEnrollments(
              res.data.filter((item) => item.status === 'approved' && item.ikutTuton !== false)
            );
          }
        })
        .catch(() => { });
    } else if (hasAnyRole(user.primary_role, ROLE_GROUPS.ELEARNING_STAFF)) {
      lecturerApi
        .listKelas()
        .then((res) => {
          if (active) {
            const nidn = user.dosenProfile?.nidn;
            const list =
              user.primary_role === 'dosen' && nidn
                ? res.data.filter((k) => k.dosen.nidn === nidn)
                : res.data;
            setLecturerClasses(list);
          }
        })
        .catch(() => { });
    }
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const isLecturerRole = hasAnyRole(user.primary_role, ROLE_GROUPS.ELEARNING_STAFF);
  const studentMatch = pathname.match(/^\/elearning\/kelas\/([^/]+)/);
  const lecturerMatch = pathname.match(/^\/elearning\/dosen\/kelas\/([^/]+)/);
  const activeStudentKelasId = !isLecturerRole && studentMatch ? studentMatch[1] : null;
  const activeLecturerKelasId = isLecturerRole && lecturerMatch ? lecturerMatch[1] : null;
  const inCourseRoom = Boolean(activeStudentKelasId || activeLecturerKelasId);

  const changeFontScale = (next: ElearningFontScale) => {
    setFontScale(next);
    try {
      localStorage.setItem('mystiepi_elearning_font', next);
    } catch {
      // ignore storage errors
    }
  };

  const handleLogout = () => {
    void logout();
    navigate('/login', { replace: true });
  };

  const courseOptions = isLecturerRole
    ? lecturerClasses.map((k) => ({
      id: k.id,
      label: `${k.mataKuliah.kodeMk} — ${k.mataKuliah.namaMk}`,
      to: `/elearning/dosen/kelas/${k.id}/materi`,
    }))
    : studentEnrollments.map((e) => ({
      id: e.kelas.id,
      label: `${e.kelas.mataKuliah.kodeMk} — ${e.kelas.mataKuliah.namaMk}`,
      to: `/elearning/kelas/${e.kelas.id}/sesi`,
    }));

  return (
    <div
      className={`app-workspace-shell h-dvh overflow-hidden flex flex-col bg-[#F4F5F7] text-[#18181B] ${FONT_SIZE_CLASS[fontScale]}`}
    >
      {/* Utility Top Strip ala ElearningUT */}
      <div className="shrink-0 bg-[#111317] text-zinc-300 border-b border-zinc-800 px-4 sm:px-5 h-8 flex items-center justify-between text-[11px] font-mono">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-white hover:text-[#CCFF00] font-bold uppercase transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>MySTIEPI Portal</span>
          </Link>
          <span className="text-zinc-600 hidden sm:inline">|</span>
          <Link
            to="/perpustakaan"
            className="hidden sm:inline-flex items-center gap-1.5 hover:text-white transition-colors shrink-0"
          >
            <Library className="w-3.5 h-3.5" />
            <span>Perpustakaan Digital (RBV)</span>
          </Link>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-1" aria-label="Pengaturan ukuran huruf">
            <span className="text-zinc-500 mr-1">Teks:</span>
            {(['sm', 'base', 'lg'] as const).map((sz, idx) => (
              <button
                key={sz}
                type="button"
                onClick={() => changeFontScale(sz)}
                aria-label={`Ukuran huruf ${sz}`}
                className={`px-1.5 py-0.5 rounded font-bold cursor-pointer transition-colors ${fontScale === sz
                  ? 'bg-[#DC171F] text-white'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                  }`}
              >
                {idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+'}
              </button>
            ))}
          </div>
          <span className="hidden md:inline text-zinc-400 truncate max-w-[200px]">
            {user.nama_lengkap}
          </span>
        </div>
      </div>

      {/* Main E-Learning Header */}
      <header className="shrink-0 z-30 h-12 bg-[#18181B] text-white border-b border-zinc-800 px-4 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="lg:hidden p-1.5 rounded-lg border border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
            aria-label="Buka menu e-learning"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleDesktopSidebar}
            className="hidden lg:inline-flex p-1.5 rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            aria-label={sidebarCollapsed ? 'Tampilkan sidebar e-learning' : 'Sembunyikan sidebar e-learning'}
            title={sidebarCollapsed ? 'Tampilkan sidebar' : 'Sembunyikan sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          <Link to="/elearning" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/images/real/stiepi-logo.jpg"
              alt="Logo STIEPI"
              className="w-8 h-8 rounded-lg bg-white p-0.5 object-cover shrink-0"
            />
            <div className="leading-tight min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-sm uppercase tracking-tight truncate">
                  E-Learning Tuton STIEPI
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#DC171F] text-white font-mono text-[9px] font-bold uppercase">
                  Mode E-Learning
                </span>
              </div>
              <div className="font-mono text-[10px] text-red-300 uppercase tracking-wider truncate">
                Workspace Pembelajaran Daring
              </div>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2 shrink-0 relative">
          {activeGuide && (
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-label="Buka panduan halaman"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-zinc-800 border border-zinc-700 text-xs font-mono font-bold uppercase text-white hover:bg-zinc-700 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span className="hidden sm:inline">Panduan</span>
            </button>
          )}
          {/* Kelasku Quick Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setCourseMenuOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-zinc-800 border border-zinc-700 text-xs font-mono font-bold uppercase text-white hover:bg-zinc-700 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>Kelasku ({courseOptions.length})</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>
            {courseMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 max-w-[85vw] rounded-2xl border border-zinc-200 bg-white text-[#18181B] shadow-xl p-2 z-50 space-y-1">
                <Link
                  to="/elearning"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-[#F7F5F0] hover:bg-zinc-200"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#DC171F]" />
                  <span>Dasbor Semua Kelas</span>
                </Link>
                {courseOptions.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-zinc-500">Belum ada kelas aktif.</div>
                ) : (
                  <div className="max-h-64 overflow-y-auto space-y-0.5">
                    {courseOptions.map((c) => (
                      <Link
                        key={c.id}
                        to={c.to}
                        className="block px-3 py-2 rounded-xl text-xs font-medium hover:bg-zinc-100 truncate"
                      >
                        {c.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-zinc-700 bg-zinc-900 text-xs font-mono font-bold uppercase text-zinc-200 hover:bg-red-900/50 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Body Layout */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {mobileDrawerOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/45 lg:hidden"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Dedicated LMS Sidebar (NO KRS / Billing / LKAM clutter) */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-50 shrink-0 bg-[#1E2026] text-white border-r border-zinc-800 flex flex-col justify-between transition-all duration-200 ${
            mobileDrawerOpen ? 'translate-x-0 w-60' : '-translate-x-full lg:translate-x-0'
          } ${sidebarCollapsed ? 'lg:w-0 lg:overflow-hidden lg:border-r-0' : 'lg:w-60'}`}
        >
          <div className="flex flex-col min-h-0 flex-1">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between lg:hidden">
              <span className="font-mono text-xs font-bold uppercase">Menu E-Learning</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Tutup menu e-learning"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-3.5 border-b border-white/10 flex items-center gap-2.5">
              <UserAvatar
                name={user.nama_lengkap}
                avatarUrl={user.avatar_url}
                className="w-9 h-9 rounded-xl"
                textClassName="text-xs"
              />
              <div className="min-w-0">
                <div className="font-bold text-xs text-white truncate">{user.nama_lengkap}</div>
                <div className="font-mono text-[10px] text-zinc-400 truncate">
                  {isLecturerRole ? 'Tutor / Dosen Pengampu' : `NIM ${user.mahasiswaProfile?.nim ?? '-'}`}
                </div>
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto sidebar-scroll p-3 space-y-1.5">
              <NavLink
                to="/elearning"
                end
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${isActive
                    ? 'bg-[#DC171F] text-white'
                    : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>Dasbor Kelasku</span>
              </NavLink>

              {(activeStudentKelasId || activeLecturerKelasId) && (
                <div className="pt-3 mt-2 border-t border-white/10 space-y-1">
                  <div
                    className={`px-3 pb-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                      activeStudentKelasId ? 'text-red-300' : 'text-amber-300'
                    }`}
                  >
                    {activeStudentKelasId ? 'Navigasi Ruang Tuton' : 'Pengelolaan Kelas Dosen'}
                  </div>
                  {(activeStudentKelasId ? STUDENT_CLASS_NAV_ITEMS : LECTURER_CLASS_NAV_ITEMS).map(
                    (sub) => {
                      const SubIcon = sub.icon;
                      const base = activeStudentKelasId
                        ? `/elearning/kelas/${activeStudentKelasId}`
                        : `/elearning/dosen/kelas/${activeLecturerKelasId}`;
                      const activeClass = activeStudentKelasId
                        ? 'bg-[#DC171F] text-white font-bold'
                        : 'bg-amber-500 text-[#18181B] font-bold';
                      return (
                        <NavLink
                          key={sub.slug}
                          to={`${base}/${sub.slug}`}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                              isActive ? activeClass : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                            }`
                          }
                        >
                          <SubIcon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{sub.label}</span>
                        </NavLink>
                      );
                    }
                  )}
                </div>
              )}

              {!inCourseRoom && courseOptions.length > 0 && (
                <div className="pt-3 mt-2 border-t border-white/10 space-y-1">
                  <div className="px-3 pb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Pintasan Kelas Aktif
                  </div>
                  {courseOptions.map((c) => (
                    <Link
                      key={c.id}
                      to={c.to}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
                      <span className="truncate">{c.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </nav>
          </div>

          <div className="p-3 border-t border-white/10 space-y-1.5">
            <Link
              to="/dashboard"
              className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 bg-white/10 hover:bg-white/20 transition-colors"
            >
              <span>Kembali ke MySTIEPI</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
        </aside>

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
          <BookPageTransitionOverlay />
          <Outlet context={{ fontScale, studentEnrollments, lecturerClasses } satisfies ElearningShellContext} />
        </main>
        <GuidedWalkthrough guide={activeGuide} open={guideOpen} onClose={() => setGuideOpen(false)} />
      </div>
    </div>
  );
}
