import type { UserRole } from '@mystiepi/shared';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { studentApi, type AnnouncementItem } from '../../lib/studentApi';
import {
  getNavGroupsForRole,
  getPortalNavForRole,
} from '../../config/portalNavigation';
import { resolveWalkthroughForRoute } from '../../config/walkthroughRegistry';
import { PortalSidebar } from './PortalSidebar';
import { PortalTopbar } from './PortalTopbar';
import { BookPageTransitionOverlay } from '../ui/BookPageTransitionOverlay';
import { GuidedWalkthrough } from '../ui/GuidedWalkthrough';

const ROLE_BADGE_MAP: Record<UserRole, { label: string; badgeClass: string }> = {
  super_admin: { label: 'SUPER ADMIN', badgeClass: 'bg-[#18181B] text-amber-300' },
  mahasiswa: { label: 'PORTAL MAHASISWA', badgeClass: 'bg-[#DC171F] text-white' },
  peserta_umum: { label: 'PESERTA UMUM', badgeClass: 'bg-emerald-700 text-white' },
  dosen: { label: 'PORTAL DOSEN', badgeClass: 'bg-amber-600 text-white' },
  instruktur_asesor: { label: 'ASESOR & INSTRUKTUR', badgeClass: 'bg-violet-700 text-white' },
  admin_akademik: { label: 'ADMIN AKADEMIK', badgeClass: 'bg-[#18181B] text-white' },
  admin_keuangan: { label: 'ADMIN KEUANGAN', badgeClass: 'bg-emerald-800 text-white' },
  admin_kemahasiswaan: { label: 'ADMIN KEMAHASISWAAN', badgeClass: 'bg-sky-800 text-white' },
  admin_academy: { label: 'ADMIN ACADEMY & LSP', badgeClass: 'bg-rose-700 text-white' },
};

export function PortalLayout() {
  const { user, logout } = useAuth();
  const { pathname, search } = useLocation();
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
  const [guideOpen, setGuideOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const groups = user ? getNavGroupsForRole(user.primary_role) : null;
    if (!groups) return;
    const currentParams = new URLSearchParams(search);
    const matched =
      groups.find((g) =>
        g.children?.some((c) => {
          const [cPath, cQuery] = c.to.split('?');
          if (cQuery) {
            if (pathname !== cPath) return false;
            const tp = new URLSearchParams(cQuery);
            const tTab = tp.get('tab');
            const cTab = currentParams.get('tab');
            if (tTab) return cTab === tTab || (!cTab && (tTab === 'akademik' || tTab === 'skema'));
            return true;
          }
          return c.end ? pathname === cPath : pathname.startsWith(cPath);
        })
      ) ?? groups.find((g) => g.defaultOpen);
    if (matched) {
      setOpenGroupId(matched.id);
    }
  }, [pathname, search, user]);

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

  useEffect(() => {
    setGuideOpen(false);
  }, [pathname, search]);

  if (!user) return null;

  const navItems = getPortalNavForRole(user.primary_role);
  const navGroups = getNavGroupsForRole(user.primary_role);
  const roleMeta = ROLE_BADGE_MAP[user.primary_role];
  const currentParams = new URLSearchParams(search);
  const matchedGroupChild = navGroups
    ?.flatMap((g) =>
      (g.children ?? []).map((c) => ({ label: c.label, category: g.label, to: c.to, end: c.end }))
    )
    .find((m) => {
      const [base, query] = m.to.split('?');
      if (query) {
        if (pathname !== base) return false;
        const tp = new URLSearchParams(query);
        const tTab = tp.get('tab');
        const cTab = currentParams.get('tab');
        if (tTab) return cTab === tTab || (!cTab && (tTab === 'akademik' || tTab === 'skema'));
        return true;
      }
      return base === '/dashboard' ? pathname === base : pathname.startsWith(base);
    });
  const matchedPortalNav = navItems.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );
  const activeNav = matchedGroupChild
    ? {
        ...(matchedPortalNav ?? navItems[0]),
        label: matchedGroupChild.label,
        description: matchedGroupChild.category,
      }
    : (matchedPortalNav ?? navItems[0]);

  const activeGuide = user
    ? resolveWalkthroughForRoute(pathname, search, user.primary_role)
    : null;

  const handleLogout = () => {
    void logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="h-dvh overflow-hidden flex bg-[#F7F5F0] text-[#18181B]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <PortalSidebar
        user={user}
        roleMeta={roleMeta}
        navItems={navItems}
        sidebarOpen={sidebarOpen}
        sidebarCollapsed={sidebarCollapsed}
        openGroupId={openGroupId}
        onCloseMobile={() => setSidebarOpen(false)}
        onExpandSidebar={() => setSidebarCollapsed(false)}
        onToggleGroup={(groupId) =>
          setOpenGroupId((prev) => (prev === groupId ? null : groupId))
        }
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full">
        <PortalTopbar
          userRole={user.primary_role}
          pageTitle={activeNav?.label ?? 'Portal Akademik'}
          sidebarCollapsed={sidebarCollapsed}
          bellOpen={bellOpen}
          bellRef={bellRef}
          announcements={announcements}
          hasGuide={Boolean(activeGuide)}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenMobileSidebar={() => setSidebarOpen(true)}
          onToggleDesktopSidebar={toggleDesktopSidebar}
          onToggleBell={() => setBellOpen((prev) => !prev)}
          onLogout={handleLogout}
        />

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
          <BookPageTransitionOverlay />
          <Outlet />
        </main>
        <GuidedWalkthrough guide={activeGuide} open={guideOpen} onClose={() => setGuideOpen(false)} />
      </div>
    </div>
  );
}
