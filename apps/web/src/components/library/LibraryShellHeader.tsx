import { hasAnyRole, ROLE_GROUPS } from '@mystiepi/shared';
import { ArrowLeft, BookOpen, GraduationCap, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SessionUser } from '../../lib/api';

interface LibraryShellHeaderProps {
  user: SessionUser | null;
  inRouter: boolean;
}

export function LibraryShellHeader({ user, inRouter }: LibraryShellHeaderProps) {
  const showElearning =
    user !== null && hasAnyRole(user.primary_role, ROLE_GROUPS.LIBRARY_PRIVILEGED);

  const NavAnchor = ({
    to,
    className,
    children,
  }: {
    to: string;
    className: string;
    children: React.ReactNode;
  }) =>
    inRouter ? (
      <Link to={to} className={className}>
        {children}
      </Link>
    ) : (
      <a href={to} className={className}>
        {children}
      </a>
    );

  return (
    <header className="library-shell-bar sticky top-0 z-30 h-14 border-b border-white/15 bg-[#18181B] text-white shadow-sm">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <NavAnchor
            to={user ? '/dashboard' : '/'}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/20 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{user ? 'Portal MySTIEPI' : 'Beranda Kampus'}</span>
          </NavAnchor>
          <div className="hidden sm:flex items-center gap-2 min-w-0">
            <BookOpen className="h-4 w-4 text-[#CCFF00] shrink-0" />
            <span className="font-display text-xs font-extrabold uppercase tracking-wider truncate">
              Perpustakaan Digital &amp; Ruang Baca Virtual
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {showElearning && (
            <NavAnchor
              to="/elearning"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-200 transition-colors hover:bg-white/10"
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#CCFF00]" />
              <span className="hidden md:inline">E-Learning</span>
            </NavAnchor>
          )}
          {user ? (
            <NavAnchor
              to="/dashboard/profile"
              className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white hover:bg-white/20"
            >
              <span className="max-w-[140px] truncate">{user.nama_lengkap}</span>
              {user.mahasiswaProfile?.nim && (
                <span className="hidden md:inline text-[#CCFF00]">
                  • {user.mahasiswaProfile.nim}
                </span>
              )}
            </NavAnchor>
          ) : (
            <NavAnchor
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0A0A0A] transition-colors hover:bg-[#b9eb00]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Masuk Portal</span>
            </NavAnchor>
          )}
        </div>
      </div>
    </header>
  );
}
