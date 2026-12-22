import type { UserRole } from '@mystiepi/shared';
import {
  Bell,
  BookOpen,
  BriefcaseBusiness,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
} from 'lucide-react';
import { useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../lib/api';
import type { AnnouncementItem } from '../../lib/studentApi';

interface PortalTopbarProps {
  userRole: UserRole;
  pageTitle: string;
  sidebarCollapsed: boolean;
  bellOpen: boolean;
  bellRef: RefObject<HTMLDivElement | null>;
  announcements: AnnouncementItem[];
  onOpenMobileSidebar: () => void;
  onToggleDesktopSidebar: () => void;
  onToggleBell: () => void;
  onLogout: () => void;
}

export function PortalTopbar({
  userRole,
  pageTitle,
  sidebarCollapsed,
  bellOpen,
  bellRef,
  announcements,
  onOpenMobileSidebar,
  onToggleDesktopSidebar,
  onToggleBell,
  onLogout,
}: PortalTopbarProps) {
  const showElearningLauncher = userRole === 'mahasiswa' || userRole === 'dosen';
  const showEntrepreneurshipLauncher =
    userRole === 'mahasiswa' ||
    userRole === 'dosen' ||
    userRole === 'super_admin' ||
    userRole === 'admin_kemahasiswaan';
  const [ssoLaunching, setSsoLaunching] = useState(false);

  const handleOpenEntrepreneurship = async () => {
    if (ssoLaunching) return;
    setSsoLaunching(true);
    try {
      const { data } = await authApi.issueSsoCode();
      const baseUrl =
        import.meta.env.VITE_ENTREPRENEURSHIP_WEB_URL?.trim() || 'http://localhost:5174';
      window.location.href = `${baseUrl.replace(/\/+$/, '')}/auth/sso?code=${encodeURIComponent(data.code)}`;
    } catch {
      setSsoLaunching(false);
    }
  };

  return (
    <header className="print:hidden shrink-0 z-30 h-16 backdrop-blur border-b px-4 sm:px-6 flex items-center justify-between gap-4 bg-white/95 text-[#18181B] border-zinc-200">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 cursor-pointer"
          aria-label="Buka navigasi portal"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={onToggleDesktopSidebar}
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
            STIE Perbankan Indonesia // Portal Akademik
          </div>
          <div className="font-display font-bold text-sm sm:text-base uppercase truncate">
            {pageTitle}
          </div>
        </div>
      </div>

      <div ref={bellRef} className="flex items-center gap-2 shrink-0 relative">
        {showElearningLauncher && (
          <Link
            to="/elearning"
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#18181B] text-white text-[11px] font-mono font-bold uppercase hover:bg-zinc-800 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span>Buka E-Learning</span>
          </Link>
        )}

        {showEntrepreneurshipLauncher && (
          <button
            type="button"
            onClick={handleOpenEntrepreneurship}
            disabled={ssoLaunching}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-zinc-300 bg-white text-[#18181B] text-[11px] font-mono font-bold uppercase hover:bg-[#F7F5F0] transition-colors cursor-pointer disabled:opacity-60"
            title="Masuk ke Portal Entrepreneurship (Business Lab 3E) via SSO"
          >
            <BriefcaseBusiness className="w-3.5 h-3.5 text-[#DC171F]" />
            <span>{ssoLaunching ? 'Menghubungkan...' : 'Business Lab'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleBell}
          aria-label="Pengumuman portal"
          className="relative p-2 rounded-full border border-zinc-300 bg-white text-zinc-700 hover:bg-[#F7F5F0] cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {announcements.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#DC171F]" />
          )}
        </button>

        {bellOpen && (
          <div className="absolute right-0 top-12 w-80 max-w-[90vw] bg-white text-[#18181B] border border-zinc-200 rounded-2xl shadow-lg p-4 space-y-3 z-50">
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
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-zinc-300 bg-[#F7F5F0] text-[#18181B] text-xs font-mono font-bold uppercase hover:bg-zinc-200 transition-colors"
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Profil</span>
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-zinc-300 bg-white text-xs font-mono font-bold uppercase text-zinc-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Keluar</span>
        </button>
      </div>
    </header>
  );
}
