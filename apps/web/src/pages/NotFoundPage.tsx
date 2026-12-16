import { ArrowLeft, Compass, Home } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function NotFoundPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-[#F7F5F0] text-[#18181B] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white border border-zinc-200 rounded-3xl p-8 sm:p-10 shadow-xs text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 font-mono text-[11px] font-bold uppercase text-[#DC171F]">
          <Compass className="w-3.5 h-3.5" /> HTTP 404 • Halaman Tidak Ditemukan
        </div>

        <div className="space-y-2">
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight">
            Rute Tidak Tersedia
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Alamat halaman yang Anda buka tidak ditemukan atau telah dipindahkan. Gunakan tombol di
            bawah ini untuk kembali dengan aman.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali
          </button>
          <Link
            to={user ? '/dashboard' : '/'}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#DC171F] text-white text-xs font-mono font-bold uppercase hover:bg-red-700"
          >
            <Home className="w-3.5 h-3.5" />
            {user ? 'Ke Beranda Portal' : 'Ke Beranda STIEPI'}
          </Link>
        </div>
      </div>
    </main>
  );
}
