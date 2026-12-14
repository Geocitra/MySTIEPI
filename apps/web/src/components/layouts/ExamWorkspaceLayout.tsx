import { ArrowLeft, GraduationCap, LogOut } from 'lucide-react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function ExamWorkspaceLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const returnPath = user.primary_role === 'mahasiswa' ? '/elearning' : '/dashboard/academy';

  const handleLogout = () => {
    void logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-workspace-shell min-h-dvh flex flex-col bg-[#F7F5F0] text-[#18181B]">
      <header className="sticky top-0 z-30 bg-[#18181B] text-white border-b border-zinc-800 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#DC171F] text-white shrink-0">
            <GraduationCap className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex items-center gap-2">
            <span className="font-display font-extrabold text-sm uppercase tracking-tight truncate">
              STIEPI Exam Runner
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/20 text-red-200">
              Mode Fokus Ujian
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs shrink-0">
          <span className="hidden md:inline font-mono text-zinc-300">
            {user.nama_lengkap}
            {user.mahasiswaProfile?.nim ? ` (${user.mahasiswaProfile.nim})` : ''}
          </span>
          <Link
            to={returnPath}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase px-3.5 py-1.5 rounded-full bg-zinc-800 border border-zinc-700 text-white hover:bg-zinc-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Keluar Ruang Ujian</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar akun"
            className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase px-3 py-1.5 rounded-full border border-zinc-700 text-zinc-300 hover:bg-red-900/40 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}
