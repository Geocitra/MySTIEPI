import type { UserRole } from '@mystiepi/shared';
import { LogOut, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: readonly UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="min-h-[55vh] flex items-center justify-center px-6">
        <div className="font-mono text-xs uppercase tracking-widest text-zinc-500 animate-pulse">
          Memverifikasi sesi MySTIEPI...
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    const redirectTarget = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirectTarget}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.primary_role)) {
    return (
      <section className="max-w-2xl mx-auto px-6 py-16">
        <div className="bg-white border border-zinc-200 rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <span className="inline-block font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-red-100 text-red-700">
            403 // AKSES DIBATASI
          </span>
          <h1 className="font-display font-extrabold text-2xl uppercase">
            Role Anda Tidak Memiliki Akses
          </h1>
          <p className="text-sm text-zinc-600">
            Halaman ini hanya tersedia untuk role tertentu. Akun Anda saat ini masuk sebagai{' '}
            <strong className="font-mono">{user.primary_role}</strong>.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              to="/dashboard"
              className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-800"
            >
              Kembali ke Dashboard
            </Link>
            <button
              type="button"
              onClick={() => {
                void logout();
                navigate('/login', { replace: true });
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-zinc-300 bg-white text-[#18181B] font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-100 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar &amp; Ganti Akun
            </button>
          </div>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
