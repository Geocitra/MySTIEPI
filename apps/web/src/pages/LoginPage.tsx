import { LoginSchema, type LoginInput } from '@mystiepi/shared';
import { ArrowRight, KeyRound, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { validateWithSchema } from '../lib/validation';

const DEMO_STUDENTS = [
  { email: 'mhs1@stiepi.ac.id', name: 'Aulia Putri Rahma', nim: '202601001', program: 'S1 Manajemen' },
  { email: 'mhs2@stiepi.ac.id', name: 'Raka Pratama Putra', nim: '202601002', program: 'S1 Manajemen' },
  { email: 'mhs3@stiepi.ac.id', name: 'Siti Nurhaliza', nim: '202602001', program: 'S1 Akuntansi' },
  { email: 'mhs4@stiepi.ac.id', name: 'Bagas Adriansyah', nim: '202603001', program: 'D3 Perbankan & Keuangan' },
] as const;

function sanitizeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

export function LoginPage() {
  const { user, isAuthenticated, isLoading, login, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo = sanitizeRedirect(searchParams.get('redirect'));

  if (!isLoading && isAuthenticated && user) {
    return (
      <section className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-zinc-200 rounded-3xl p-8 text-center space-y-5 shadow-sm">
          <span className="inline-block font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-[#DC171F] text-white">
            SESI AKTIF // {(user.primary_role ?? 'aktif').toUpperCase()}
          </span>
          <h1 className="font-display font-extrabold text-2xl uppercase text-[#18181B]">
            Anda Sudah Masuk Sebagai {user.nama_lengkap}
          </h1>
          <p className="text-sm text-zinc-600">
            Akun aktif: <strong className="font-mono">{user.email}</strong>. Jika ingin masuk
            menggunakan NIM/NIDN atau role lain, silakan keluar terlebih dahulu.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={redirectTo}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-800"
            >
              <span>Buka Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-zinc-300 bg-white text-[#18181B] font-mono text-xs font-bold uppercase tracking-wider hover:bg-red-50 hover:text-red-700 hover:border-red-200 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar &amp; Ganti Akun</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const submitCredentials = async (credentials: LoginInput) => {
    setSubmitting(true);
    setError(null);
    try {
      await login(credentials, rememberMe);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal. Periksa kembali akun Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(LoginSchema, { identifier, password });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }

    await submitCredentials(parsed.data);
  };

  const handleDemoLogin = async (email: string) => {
    await submitCredentials({ identifier: email, password: 'password123' });
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 bg-[#18181B] text-white rounded-3xl p-7 sm:p-9 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <span className="inline-block font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-[#DC171F] text-white">
              PORTAL TERPADU // MYSTIEPI
            </span>
            <h1 className="font-display font-extrabold text-3xl uppercase leading-tight">
              Masuk ke LMS &amp; Academy
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Pintu masuk tunggal untuk seluruh sivitas STIE Perbankan Indonesia dan peserta
              pelatihan.
            </p>
          </div>

          <div className="space-y-3 border-t border-white/15 pt-5 text-xs text-zinc-300">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Mahasiswa:</strong> masuk menggunakan{' '}
                <code className="font-mono text-white">NIM</code> atau Email kampus.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Dosen &amp; Asesor:</strong> masuk dengan{' '}
                <code className="font-mono text-white">NIDN</code> atau Email.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Sesi Aman:</strong> token akses diperbarui otomatis
                melalui refresh cookie terenkripsi.
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-3xl p-7 sm:p-9 shadow-sm">
          <div className="mb-6">
            <h2 className="font-display font-extrabold text-2xl uppercase text-[#18181B]">
              Login Akun
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 mt-1">
              Masukkan NIM, NIDN, atau Email terdaftar beserta password Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                NIM / NIDN / EMAIL *
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="cth. 202501001 atau nama@stiepi.ac.id"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                PASSWORD *
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-zinc-300"
              />
              <span>Ingat sesi login di perangkat ini</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              <span>{submitting ? 'Memproses Login...' : 'Masuk ke Portal'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {(import.meta.env.DEV || import.meta.env.VITE_SHOW_STUDENT_DEMO_LOGIN === 'true') && (
            <div className="mt-7 border-t border-zinc-200 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-extrabold text-base uppercase text-[#18181B]">
                  Coba masuk sebagai mahasiswa
                </h3>
                <span className="rounded-full bg-red-50 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-[#DC171F]">
                  Akun demo
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                Pilih akun untuk masuk melalui API menggunakan data demo yang sudah di-seed.
              </p>
              <div className="mt-4 divide-y divide-slate-300">
                {DEMO_STUDENTS.map((student) => (
                  <button
                    key={student.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDemoLogin(student.email)}
                    className="login-demo-account w-full border-0 rounded-none bg-transparent px-3.5 py-3 text-left transition hover:bg-[#F7F5F0] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="block text-sm font-bold text-[#18181B]">
                      {student.name}
                    </span>
                    <span className="mt-1 block text-xs text-zinc-600">
                      {student.program} · NIM {student.nim}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-zinc-500">
                Akun mahasiswa demo harus tersedia dan aktif pada API.
              </p>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
            <span>
              Belum punya akun umum?{' '}
              <Link to="/register" className="font-bold text-[#DC171F] hover:underline">
                Daftar Peserta Umum
              </Link>
            </span>
            <Link to="/pmb" className="font-semibold text-[#18181B] hover:underline">
              Pendaftaran Mahasiswa Baru (PMB) →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
