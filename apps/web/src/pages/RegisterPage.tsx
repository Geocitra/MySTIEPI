import { RegisterPublicSchema } from '@mystiepi/shared';
import { ArrowRight, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { validateWithSchema } from '../lib/validation';

export function RegisterPage() {
  const { isAuthenticated, isLoading, registerPublic } = useAuth();
  const navigate = useNavigate();

  const [namaLengkap, setNamaLengkap] = useState('');
  const [email, setEmail] = useState('');
  const [noHp, setNoHp] = useState('');
  const [instansi, setInstansi] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(RegisterPublicSchema, {
      nama_lengkap: namaLengkap,
      email,
      password,
      ...(noHp.trim() ? { no_hp: noHp.trim() } : {}),
      ...(instansi.trim() ? { instansi: instansi.trim() } : {}),
      ...(jabatan.trim() ? { jabatan: jabatan.trim() } : {}),
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await registerPublic(parsed.data);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal diproses.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-white border border-zinc-200 rounded-3xl p-7 sm:p-9 shadow-sm space-y-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-emerald-700 text-white">
            <UserPlus className="w-3.5 h-3.5" /> REGISTRASI PESERTA UMUM
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase text-[#18181B]">
            Buat Akun Peserta Umum
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Akun ini diperuntukkan bagi masyarakat umum/mitra. Untuk{' '}
            <strong>Mahasiswa aktif STIEPI</strong>, silakan langsung login menggunakan NIM tanpa
            mendaftar di sini.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                NAMA LENGKAP *
              </label>
              <input
                type="text"
                required
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                placeholder="Nama sesuai KTP"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                EMAIL AKTIF *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@domain.com"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                NO. WHATSAPP / HP (OPSIONAL)
              </label>
              <input
                type="text"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#18181B]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                PASSWORD *
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                INSTANSI / UMKM (OPSIONAL)
              </label>
              <input
                type="text"
                value={instansi}
                onChange={(e) => setInstansi(e.target.value)}
                placeholder="Nama perusahaan / usaha"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-zinc-600 mb-1.5">
                JABATAN (OPSIONAL)
              </label>
              <input
                type="text"
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                placeholder="cth. Staf Keuangan / Owner"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-sm focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
          >
            <span>{submitting ? 'Mendaftarkan Akun...' : 'Buat Akun Peserta Umum'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
          <span>
            Sudah punya akun?{' '}
            <Link to="/login" className="font-bold text-[#DC171F] hover:underline">
              Masuk di sini
            </Link>
          </span>
          <Link to="/pmb" className="font-semibold text-[#18181B] hover:underline">
            Ingin daftar kuliah S1? Buka PMB →
          </Link>
        </div>
      </div>
    </section>
  );
}
