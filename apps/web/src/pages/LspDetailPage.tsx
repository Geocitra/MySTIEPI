import { ArrowLeft, ArrowUpRight, Award, CheckCircle2, ClipboardList, Layers } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { BrutalButton } from '../components/ui/BrutalButton';
import { LSP_SCHEMES } from '../data/campusData';
import type { ModalContextData } from '../types/campus';
import { ACCENT_STYLES } from '../utils/accentStyles';

interface LspDetailPageProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function LspDetailPage({ onOpenModal }: LspDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const scheme = LSP_SCHEMES.find((item) => item.id === id);

  if (!scheme) {
    return <Navigate to="/lsp" replace />;
  }

  const style = ACCENT_STYLES[scheme.accent];
  const relatedSchemes = LSP_SCHEMES.filter((item) => item.id !== scheme.id).slice(0, 3);

  return (
    <>
      <section className="py-12 sm:py-16 bg-[#CCFF00] border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <Link
            to="/lsp"
            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-white border-2 border-[#0A0A0A] px-3 py-1.5 brutal-shadow-sm hover:bg-[#0A0A0A] hover:text-[#CCFF00] mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            KEMBALI KE OPEN PELATIHAN HUB
          </Link>

          <div className="bg-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow-lg p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <span className="bg-[#0A0A0A] text-[#CCFF00] font-mono text-xs font-bold uppercase px-3 py-1">
                  {scheme.code}
                </span>
                <span
                  className={`font-mono text-xs font-bold uppercase px-3 py-1 border-2 border-[#0A0A0A] ${style.badge}`}
                >
                  {scheme.audience}
                </span>
                <span className="font-mono text-xs font-bold uppercase bg-white border-2 border-[#0A0A0A] px-3 py-1">
                  {scheme.category}
                </span>
              </div>

              <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase leading-none mb-4">
                {scheme.title}
              </h1>
              <p className="text-base sm:text-lg leading-relaxed text-[#0A0A0A]/85 max-w-3xl mb-6">
                {scheme.overview}
              </p>

              <div className="flex flex-wrap items-center gap-4 font-mono text-xs font-bold uppercase mb-6">
                <span className="bg-white border-2 border-[#0A0A0A] px-3 py-2">
                  DURASI: {scheme.duration}
                </span>
                <span className="bg-white border-2 border-[#0A0A0A] px-3 py-2 text-[#1D4ED8]">
                  JADWAL: {scheme.nextBatch}
                </span>
              </div>

              <BrutalButton
                variant="dark"
                size="lg"
                onClick={() =>
                  onOpenModal({
                    intent: 'lsp',
                    subjectTitle: `${scheme.code} — ${scheme.title}`,
                  })
                }
              >
                DAFTAR ASESMEN SKEMA INI
                <ArrowUpRight className="w-5 h-5" />
              </BrutalButton>
            </div>

            <div className="lg:col-span-4">
              <div className="aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#0A0A0A] bg-zinc-900 shadow-md">
                <img
                  src={scheme.imageUrl}
                  alt={scheme.imageAlt}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 bg-white border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow p-6">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-2.5 py-1 mb-4">
              <Layers className="w-3.5 h-3.5" />
              UNIT KOMPETENSI INTI
            </div>
            <ul className="space-y-3 text-sm font-medium">
              {scheme.competencyUnits.map((unit) => (
                <li key={unit} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#1D4ED8]" />
                  <span>{unit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow p-6">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#FF4D00] text-white px-2.5 py-1 mb-4 border border-[#0A0A0A]">
              <ClipboardList className="w-3.5 h-3.5" />
              PERSYARATAN PESERTA
            </div>
            <ul className="space-y-3 text-sm font-medium">
              {scheme.prerequisites.map((req) => (
                <li key={req} className="flex items-start gap-2">
                  <span className="font-bold">•</span>
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#0A0A0A] text-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow p-6">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#CCFF00] text-[#0A0A0A] px-2.5 py-1 mb-4">
              <Award className="w-3.5 h-3.5" />
              ALUR UJI KOMPETENSI (TUK)
            </div>
            <ol className="space-y-3 text-sm">
              {scheme.assessmentFlow.map((step, idx) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span className="font-mono font-bold text-[#CCFF00]">0{idx + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="py-12 bg-[#F3F1EC] border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display font-extrabold text-2xl uppercase mb-6">
            SKEMA SERTIFIKASI LSP LAINNYA
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {relatedSchemes.map((item) => (
              <Link
                key={item.id}
                to={`/lsp/${item.id}`}
                className="bg-white border-3 border-[#0A0A0A] brutal-shadow p-5 hover:bg-[#CCFF00] transition-colors block"
              >
                <div className="font-mono text-xs font-bold mb-1">{item.code}</div>
                <div className="font-display font-extrabold text-lg uppercase mb-2">
                  {item.title}
                </div>
                <div className="font-mono text-xs text-[#1D4ED8] font-bold">{item.nextBatch}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
