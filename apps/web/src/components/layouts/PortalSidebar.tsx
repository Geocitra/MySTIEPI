import type { UserRole } from '@mystiepi/shared';
import { BookOpen, ExternalLink, Library, LogOut, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import {
  getNavGroupsForRole,
  type PortalNavItem,
} from '../../config/portalNavigation';
import type { SessionUser } from '../../lib/api';
import { UserAvatar } from '../common/UserAvatar';
import { SidebarNavGroup } from './SidebarNavGroup';
import { SidebarQuickSearch } from './SidebarQuickSearch';

interface PortalSidebarProps {
  user: SessionUser;
  roleMeta: { label: string; badgeClass: string };
  navItems: readonly PortalNavItem[];
  sidebarOpen: boolean;
  sidebarCollapsed: boolean;
  openGroupId: string | null;
  onCloseMobile: () => void;
  onExpandSidebar: () => void;
  onToggleGroup: (groupId: string) => void;
  onLogout: () => void;
}

export function PortalSidebar({
  user,
  roleMeta,
  navItems,
  sidebarOpen,
  sidebarCollapsed,
  openGroupId,
  onCloseMobile,
  onExpandSidebar,
  onToggleGroup,
  onLogout,
}: PortalSidebarProps) {
  const canOpenElearning: readonly UserRole[] = ['mahasiswa'];
  const showElearningShortcut = canOpenElearning.includes(user.primary_role);
  const navGroups = getNavGroupsForRole(user.primary_role);

  return (
    <aside
      className={`print:hidden fixed lg:static inset-y-0 left-0 z-50 h-full shrink-0 bg-[#18181B] text-white flex flex-col justify-between transition-all duration-300 ease-in-out ${
        sidebarCollapsed ? 'w-72 lg:w-20' : 'w-72'
      } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
    >
      <div className="flex flex-col min-h-0 flex-1">
        {/* Sidebar Brand */}
        <div
          className={`h-16 border-b border-white/10 flex items-center shrink-0 ${
            sidebarCollapsed ? 'px-4 lg:justify-center justify-between' : 'px-5 justify-between'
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
                MySTIEPI Portal
              </div>
              <div className="font-mono text-[10px] text-zinc-400 uppercase tracking-widest">
                Portal Akademik Terpadu
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Tutup menu portal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Identity Summary */}
        <div
          className={`px-5 py-4 border-b border-white/10 flex items-center gap-3 ${
            sidebarCollapsed ? 'lg:hidden' : ''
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

        {/* Quick Search (Mahasiswa) */}
        {user.primary_role === 'mahasiswa' && (
          <SidebarQuickSearch
            collapsed={sidebarCollapsed}
            onExpandSidebar={onExpandSidebar}
            onNavigate={onCloseMobile}
          />
        )}

        {/* Administrative Navigation */}
        <nav className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4 space-y-1.5">
          {navGroups
            ? navGroups.map((group) => (
                <SidebarNavGroup
                  key={group.id}
                  group={group}
                  collapsed={sidebarCollapsed}
                  isOpen={openGroupId === group.id}
                  onToggle={() => onToggleGroup(group.id)}
                  onExpandSidebar={onExpandSidebar}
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
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                        sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
                      } ${
                        isActive
                          ? 'bg-[#DC171F] text-white font-semibold shadow-sm'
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

          {/* Cross-App Workspace Launchers */}
          <div className="pt-3 mt-3 border-t border-white/10 space-y-1.5">
            <div
              className={`px-3.5 pb-0.5 font-mono text-[9px] font-bold uppercase tracking-widest text-zinc-500 ${
                sidebarCollapsed ? 'lg:hidden' : ''
              }`}
            >
              Aplikasi Terintegrasi
            </div>
            {showElearningShortcut && (
              <Link
                to="/elearning"
                title={sidebarCollapsed ? 'Workspace E-Learning Tuton' : undefined}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 text-white hover:bg-[#DC171F] transition-colors ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    E-Learning Tuton
                  </span>
                </span>
                <ExternalLink
                  className={`w-3.5 h-3.5 shrink-0 text-zinc-400 ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                />
              </Link>
            )}
            <Link
              to="/perpustakaan"
              title={sidebarCollapsed ? 'Perpustakaan Digital RBV' : undefined}
              className={`flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition-colors ${
                sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Library className="w-4 h-4 shrink-0" />
                <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                  Perpustakaan Digital
                </span>
              </span>
              <ExternalLink
                className={`w-3.5 h-3.5 shrink-0 text-zinc-400 ${sidebarCollapsed ? 'lg:hidden' : ''}`}
              />
            </Link>
          </div>
        </nav>
      </div>

      {/* Footer Actions */}
      <div className="p-3 border-t border-white/10 space-y-1.5 shrink-0">
        <Link
          to="/"
          title={sidebarCollapsed ? 'Web Publik STIEPI' : undefined}
          className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition-colors ${
            sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
          }`}
        >
          <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Web Publik STIEPI</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </Link>
        <button
          type="button"
          onClick={onLogout}
          title={sidebarCollapsed ? 'Keluar Portal' : undefined}
          className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-mono font-bold uppercase text-red-300 hover:bg-red-500/15 hover:text-red-200 transition-colors cursor-pointer ${
            sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
          }`}
        >
          <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Keluar Portal</span>
          <LogOut className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </aside>
  );
}
