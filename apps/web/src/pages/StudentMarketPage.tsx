import { ArrowLeft, ArrowUpRight, ShoppingBag, Store } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../lib/api';

type PublicSkemaListItem = NonNullable<Awaited<ReturnType<typeof publicApi.listSkemas>>>['data'][number];

export function StudentMarketPage() {
  const [programs, setPrograms] = useState<PublicSkemaListItem[]>([]);

  useEffect(() => {
    let active = true;
    publicApi
      .listSkemas()
      .then((res) => {
        if (active && res && Array.isArray(res.data)) {
          setPrograms(
            res.data
              .filter(
                (s) =>
                  s.academyCategory === 'BUSINESS_MGMT' ||
                  s.academyCategory === 'CREATIVE_MEDIA' ||
                  s.academyCategory === 'DIGITAL_TECH'
              )
              .slice(0, 3)
          );
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F1] text-[#201B17]">
      <header className="border-b border-[#201B17]/10 bg-white/80">
        <div className="max-w-7xl mx-auto h-[72px] px-5 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#201B17] text-[#FFB323]">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <div>
              <div className="font-display font-extrabold text-sm uppercase tracking-wide">
                Lapak Mahasiswa
              </div>
              <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                Student marketplace
              </div>
            </div>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-600 transition-colors hover:text-[#201B17]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Ke STIEPI
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center overflow-hidden">
        <section className="w-full">
          <div className="max-w-7xl mx-auto grid items-center gap-4 px-5 py-12 sm:px-8 sm:py-16 md:grid-cols-[1.05fr_0.95fr] md:gap-10">
            <div className="relative z-10 max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-600/20 bg-emerald-50 px-3 py-1.5 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-800">
                <Store className="h-3.5 w-3.5" />
                Lapak mahasiswa · Ekosistem Bisnis STIEPI
              </div>
              <h1 className="mt-5 font-display font-extrabold text-3xl sm:text-5xl uppercase leading-[1.05] tracking-tight">
                Karya &amp; Tenant Mahasiswa STIEPI.
              </h1>
              <p className="mt-4 max-w-lg text-sm sm:text-base leading-relaxed text-zinc-600">
                Etalase produk usaha rintisan, pelatihan praktik Business Lab, dan inovasi UMKM
                mahasiswa STIEPI Padang.
              </p>

              <div className="mt-7 space-y-2.5">
                {programs.length > 0 ? (
                  programs.map((p) => (
                    <Link
                      key={p.id}
                      to={`/lsp/${p.id}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#201B17]/10 bg-white px-4 py-3 shadow-sm hover:border-[#E96528] transition-colors"
                    >
                      <div>
                        <div className="font-mono text-[9px] uppercase tracking-widest text-[#B74417]">
                          {p.academyCategory}
                        </div>
                        <div className="text-xs font-bold text-[#201B17]">{p.namaSkema}</div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-zinc-500 shrink-0" />
                    </Link>
                  ))
                ) : (
                  <Link
                    to="/lsp"
                    className="inline-flex items-center gap-3 rounded-2xl border border-[#201B17]/10 bg-white px-4 py-3 shadow-sm hover:border-[#E96528]"
                  >
                    <div>
                      <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-500">
                        Business Lab &amp; Workshop
                      </div>
                      <div className="text-xs font-bold">Jelajahi Program Inkubasi &amp; Pelatihan</div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-zinc-500" />
                  </Link>
                )}
              </div>

              <div className="mt-8">
                <Link
                  to="/ecosystem"
                  className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#201B17] underline underline-offset-4 transition-colors hover:text-[#B74417]"
                >
                  Lihat ekosistem kampus
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="relative mx-auto flex min-h-52 w-full max-w-lg items-center justify-center md:min-h-[380px]">
              <div className="absolute h-48 w-48 rounded-full bg-[#FFE2B8] sm:h-64 sm:w-64 md:h-80 md:w-80" />
              <img
                src="/images/student-business-products.png"
                alt="Produk usaha mahasiswa: kopi dan apparel"
                className="relative z-10 w-full max-w-[400px] object-contain"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#201B17]/10 bg-white/60">
        <div className="max-w-7xl mx-auto px-5 py-4 sm:px-8 flex items-center justify-between gap-4">
          <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-zinc-500">
            Lapak Mahasiswa · Powered by STIEPI
          </span>
          <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-zinc-400">
            Coffee · Apparel · Local finds
          </span>
        </div>
      </footer>
    </div>
  );
}
