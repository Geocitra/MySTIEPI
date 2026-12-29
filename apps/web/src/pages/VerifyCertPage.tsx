import { Award, CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { publicApi, type CertificateVerifyResult } from '../lib/api';
import { InfoTooltip } from '../components/ui/InfoTooltip';

export function VerifyCertPage() {
  const { token: paramToken } = useParams<{ token?: string }>();
  const [token, setToken] = useState(paramToken ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CertificateVerifyResult | null>(null);

  const runVerify = async (targetToken: string) => {
    if (!targetToken.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await publicApi.verifyCertificate(targetToken.trim());
      setResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Token sertifikat tidak valid');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramToken) {
      setToken(paramToken);
      void runVerify(paramToken);
    }
  }, [paramToken]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runVerify(token);
  };

  return (
    <div className="bg-white text-[#18181B]">
      <section className="relative overflow-hidden bg-[#18181B] text-white border-b border-zinc-200">
        <img
          src="/images/banners/verify-hero.jpg"
          alt="Verifikasi Sertifikat Kompetensi Resmi STIEPI"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/35" />
        <div className="relative z-10 max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#DC171F] text-white font-mono text-xs font-bold uppercase tracking-[0.2em] px-3.5 py-1.5">
            <Award className="w-3.5 h-3.5" /> VERIFIKASI SERTIFIKAT RESMI
          </div>
          <h1 className="inline-flex items-center justify-center gap-2 font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight">
            <span>CEK KEASLIAN SERTIFIKAT LSP &amp; EVENT</span>
            <InfoTooltip
              title="Cara Cek Sertifikat"
              description="Scan QR Code di sudut sertifikat untuk membuka tautan verifikasi otomatis, atau salin kode Token UUID yang tercetak di bawah QR Code ke kolom pencarian."
              align="center"
            />
          </h1>
          <p className="text-sm text-white/85 max-w-xl mx-auto">
            Masukkan Token UUID dari QR Code pada sertifikat kompetensi BNSP, sertifikat pelatihan,
            atau sertifikat seminar STIE Perbankan Indonesia.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto pt-4">
            <input
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Contoh: 550e8400-e29b-41d4-a716-446655440000"
              className="flex-1 px-4 py-3 rounded-full bg-white text-[#18181B] border border-white/40 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white text-[#18181B] text-xs font-semibold uppercase tracking-wider hover:bg-[#F4F1EA] cursor-pointer"
            >
              <Search className="w-4 h-4" />
              {loading ? 'Memeriksa...' : 'Verifikasi'}
            </button>
          </form>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-6 py-14">
        {error && (
          <div className="p-6 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-700">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <strong>Verifikasi Gagal:</strong> {error}
            </div>
          </div>
        )}

        {result && (
          <div className="p-5 sm:p-8 bg-[#F7F5F0] rounded-2xl border border-zinc-200 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-bold">
                {result.valid ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="text-emerald-700">SERTIFIKAT VALID &amp; TERDAFTAR</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-5 h-5 text-red-600" />
                    <span className="text-red-700">SERTIFIKAT DICABUT ({result.status})</span>
                  </>
                )}
              </div>
              <span className="font-mono text-xs text-zinc-500">{result.nomorSertifikat}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-5 rounded-xl border border-zinc-200 text-xs">
              <div>
                <div className="font-mono text-zinc-400 uppercase">Pemegang Sertifikat</div>
                <div className="font-bold text-base mt-0.5">{result.holderName}</div>
              </div>
              <div>
                <div className="font-mono text-zinc-400 uppercase">Skema Sertifikasi</div>
                <div className="font-bold text-sm mt-0.5">
                  {result.skema.kodeSkema} — {result.skema.namaSkema}
                </div>
              </div>
              <div>
                <div className="font-mono text-zinc-400 uppercase">Penerbit</div>
                <div className="mt-0.5">{result.skema.issuerName}</div>
              </div>
              <div>
                <div className="font-mono text-zinc-400 uppercase">Tanggal Terbit</div>
                <div className="mt-0.5">
                  {new Date(result.issuedAt).toLocaleDateString('id-ID')}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
