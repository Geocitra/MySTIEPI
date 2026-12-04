import type { ProgramKind } from '@mystiepi/shared';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LspHubSection } from '../components/sections/LspHubSection';
import { LSP_FAQ } from '../data/campusData';
import { publicApi, type SkemaSertifikasiItem } from '../lib/api';
import type { ModalContextData } from '../types/campus';

interface LspPageProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function LspPage({ onOpenModal }: LspPageProps) {
  const [skemas, setSkemas] = useState<SkemaSertifikasiItem[]>([]);
  const [kindFilter, setKindFilter] = useState<'ALL' | ProgramKind>('ALL');

  useEffect(() => {
    void publicApi.listSkemas().then((res) => {
      if (res?.data) {
        setSkemas(res.data);
      }
    });
  }, []);

  const visibleSkemas =
    kindFilter === 'ALL' ? skemas : skemas.filter((s) => s.programKind === kindFilter);

  return (
    <>
      {skemas.length > 0 && (
        <section className="py-14 sm:py-16 bg-white border-b-3 border-[#0A0A0A]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-block font-mono text-xs font-bold uppercase bg-[#1D4ED8] text-white px-2.5 py-1 mb-2">
                  KATALOG AKTIF // LEMBAGA PELATIHAN → SERTIFIKASI LSP
                </span>
                <h1 className="font-display font-extrabold text-2xl sm:text-4xl uppercase">
                  Program Pelatihan (Online/Offline) &amp; Uji Kompetensi LSP
                </h1>
                <p className="text-xs sm:text-sm text-zinc-600 mt-1 max-w-2xl">
                  Ikuti <strong>Lembaga Pelatihan</strong> (Online atau Offline di lab kampus)
                  terlebih dahulu sebagai pembekalan sebelum mendaftar <strong>Sertifikasi LSP</strong>.
                </p>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800"
              >
                <span>Masuk Portal Mahasiswa</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: 'ALL', label: 'Semua Program' },
                  { key: 'PELATIHAN', label: '1. Lembaga Pelatihan (Online/Offline)' },
                  { key: 'SERTIFIKASI_LSP', label: '2. Sertifikasi LSP (BNSP)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setKindFilter(tab.key)}
                  className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
                    kindFilter === tab.key
                      ? 'bg-[#18181B] text-white'
                      : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleSkemas.map((s) => {
                const cardImage =
                  s.programKind === 'SERTIFIKASI_LSP'
                    ? '/images/campus/lsp-certification.jpg'
                    : s.deliveryMode === 'OFFLINE'
                      ? '/images/campus/training-offline-lab.jpg'
                      : '/images/campus/training-online.jpg';

                return (
                  <article
                    key={s.id}
                    className="bg-[#F7F5F0] border-2 border-[#0A0A0A] rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div className="aspect-video overflow-hidden bg-zinc-200 border-b-2 border-[#0A0A0A]">
                      <img
                        src={cardImage}
                        alt={s.namaSkema}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5 font-mono text-[10px] font-bold uppercase">
                          <span className="px-2 py-0.5 rounded bg-[#0A0A0A] text-white">
                            {s.programKind}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-zinc-300">
                            {s.deliveryMode}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-blue-100 text-[#1D4ED8]">
                            {s.targetAudience}
                          </span>
                        </div>
                        <h3 className="font-display font-extrabold text-lg uppercase leading-snug">
                          {s.namaSkema}
                        </h3>
                        {s.deskripsi && (
                          <p className="text-xs text-zinc-700 line-clamp-2">{s.deskripsi}</p>
                        )}
                        {s.lokasiOffline && (
                          <p className="text-xs text-zinc-700 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                            <span>{s.lokasiOffline}</span>
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-zinc-300 flex items-center justify-between text-xs font-mono font-bold">
                        <span>
                          {Number(s.biaya) > 0
                            ? `Rp ${Number(s.biaya).toLocaleString('id-ID')}`
                            : 'GRATIS'}
                        </span>
                        {s.externalPortalUrl ? (
                          <a
                            href={s.externalPortalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                          >
                            Portal Umum <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <Link to="/dashboard/academy" className="text-[#18181B] hover:underline">
                            Daftar via Portal →
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <LspHubSection onOpenModal={onOpenModal} />

      <section className="py-16 sm:py-20 bg-[#F3F1EC] border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <span className="inline-block font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-2.5 py-1 mb-3">
            FAQ // SERTIFIKASI LSP
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase mb-8">
            PERTANYAAN YANG SERING DIAJUKAN
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {LSP_FAQ.map((item) => (
              <article
                key={item.q}
                className="bg-white border-3 border-[#0A0A0A] brutal-shadow p-6"
              >
                <h3 className="font-display font-extrabold text-lg uppercase mb-3 leading-snug">
                  {item.q}
                </h3>
                <p className="text-sm sm:text-base text-[#0A0A0A]/85 leading-relaxed">
                  {item.a}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
