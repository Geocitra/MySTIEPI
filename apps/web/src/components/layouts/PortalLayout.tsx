import type { UserRole } from '@mystiepi/shared';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getPortalNavForRole, STUDENT_NAV_GROUPS } from '../../config/portalNavigation';
import { useAuth } from '../../context/AuthContext';
import { studentApi, type AnnouncementItem } from '../../lib/studentApi';
import { PortalSidebar } from './PortalSidebar';
import { PortalTopbar } from './PortalTopbar';

const ROLE_BADGE_MAP: Record<UserRole, { label: string; badgeClass: string }> = {
  mahasiswa: { label: 'PORTAL MAHASISWA', badgeClass: 'bg-[#DC171F] text-white' },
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

  const navItems = getPortalNavForRole(user.primary_role);
  const roleMeta = ROLE_BADGE_MAP[user.primary_role];
  const activeNav =
    navItems.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to))) ??
    navItems[0];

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
          onOpenMobileSidebar={() => setSidebarOpen(true)}
          onToggleDesktopSidebar={toggleDesktopSidebar}
          onToggleBell={() => setBellOpen((prev) => !prev)}
          onLogout={handleLogout}
        />

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
