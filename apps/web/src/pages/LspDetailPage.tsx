import { ArrowLeft, ArrowUpRight, Award, CheckCircle2, ClipboardList, Layers } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { BrutalButton } from '../components/ui/BrutalButton';
import { LSP_SCHEMES } from '../data/campusData';
import { publicApi } from '../lib/api';
import type { ModalContextData } from '../types/campus';
import { ACCENT_STYLES } from '../utils/accentStyles';

interface LspDetailPageProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

type LiveSkema = NonNullable<Awaited<ReturnType<typeof publicApi.listSkemas>>>['data'][number];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function LspDetailPage({ onOpenModal }: LspDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const staticScheme = LSP_SCHEMES.find((item) => item.id === id);
  const isUuid = Boolean(id && UUID_REGEX.test(id));
  const [liveScheme, setLiveScheme] = useState<LiveSkema | null>(null);
  const [loadingLive, setLoadingLive] = useState(isUuid);

  useEffect(() => {
    if (!isUuid || !id) return;
    let active = true;
    publicApi
      .listSkemas()
      .then((res) => {
        if (active && res && Array.isArray(res.data)) {
          setLiveScheme(res.data.find((s) => s.id === id) ?? null);
        }
      })
      .finally(() => {
        if (active) setLoadingLive(false);
      });
    return () => {
      active = false;
    };
  }, [id, isUuid]);

  if (loadingLive) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center font-mono text-xs text-zinc-500">
        Memuat detail skema...
      </div>
    );
  }

  if (liveScheme) {
    return (
      <section className="py-12 sm:py-16 bg-[#F3F1EC] border-b-3 border-[#0A0A0A]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          <Link
            to="/lsp"
            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-white border-2 border-[#0A0A0A] px-3 py-1.5 brutal-shadow-sm hover:bg-[#0A0A0A] hover:text-[#CCFF00]"
          >
            <ArrowLeft className="w-4 h-4" />
            KEMBALI KE OPEN PELATIHAN HUB
          </Link>
          <div className="bg-white border-3 border-[#0A0A0A] brutal-shadow-lg p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className="bg-[#0A0A0A] text-[#CCFF00] font-mono text-xs font-bold uppercase px-3 py-1">
                {liveScheme.kodeSkema}
              </span>
              <span className="font-mono text-xs font-bold uppercase border-2 border-[#0A0A0A] px-3 py-1">
                {liveScheme.programKind} · {liveScheme.deliveryMode}
              </span>
              <span className="font-mono text-xs font-bold uppercase border-2 border-[#0A0A0A] px-3 py-1">
                {liveScheme.academyCategory}
              </span>
            </div>
            <h1 className="font-display font-extrabold text-3xl uppercase">{liveScheme.namaSkema}</h1>
            <p className="text-sm text-zinc-700">
              {liveScheme.deskripsi ?? 'Program pengembangan kompetensi & sertifikasi resmi STIEPI.'}
            </p>
            <div className="grid sm:grid-cols-3 gap-3 pt-2 font-mono text-xs">
              <div className="border-2 border-[#0A0A0A] p-3 bg-[#F3F1EC]">
                Biaya: <strong>Rp{Number(liveScheme.biaya).toLocaleString('id-ID')}</strong>
              </div>
              <div className="border-2 border-[#0A0A0A] p-3 bg-[#F3F1EC]">
                Passing Grade: <strong>{Number(liveScheme.passingGrade)}%</strong>
              </div>
              <div className="border-2 border-[#0A0A0A] p-3 bg-[#F3F1EC]">
                Penerbit: <strong>{liveScheme.issuerName}</strong>
              </div>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-[#0A0A0A] text-[#CCFF00] font-mono text-xs font-bold uppercase px-5 py-3"
            >
              Daftar Program Ini di Portal <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const scheme = staticScheme;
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

              <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight leading-none mb-4">
                {scheme.title}
              </h1>
              <p className="text-base sm:text-lg font-medium text-[#111111] mb-6">
                {scheme.overview}
              </p>

              <div className="flex flex-wrap gap-3">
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
                  DAFTAR SKEMA INI
                  <ArrowUpRight className="w-5 h-5" />
                </BrutalButton>
                <BrutalButton
                  variant="paper"
                  size="lg"
                  onClick={() =>
                    onOpenModal({
                      intent: 'visit',
                      subjectTitle: `Konsultasi Asesmen ${scheme.code}`,
                    })
                  }
                >
                  KONSULTASI ASESOR
                </BrutalButton>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="border-3 border-[#0A0A0A] bg-white p-5 brutal-shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[#0A0A0A] pb-3">
                  <span className="font-mono text-xs font-bold uppercase text-[#52525B]">DURASI</span>
                  <span className="font-mono text-sm font-bold text-[#0A0A0A]">{scheme.duration}</span>
                </div>
                <div className="flex items-center justify-between border-b-2 border-[#0A0A0A] pb-3">
                  <span className="font-mono text-xs font-bold uppercase text-[#52525B]">BATCH</span>
                  <span className="font-mono text-sm font-bold text-[#0A0A0A]">{scheme.nextBatch}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase text-[#52525B]">SASARAN</span>
                  <span className="font-mono text-xs font-bold text-[#0A0A0A] text-right">
                    {scheme.audience}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-[#F3F1EC] border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border-3 border-[#0A0A0A] brutal-shadow-md p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-4">
              <ClipboardList className="w-6 h-6 text-[#0A0A0A]" />
              <h2 className="font-display font-extrabold text-2xl uppercase">
                UNIT KOMPETENSI DIUJI
              </h2>
            </div>
            <ul className="space-y-3">
              {scheme.competencyUnits.map((unit) => (
                <li key={unit} className="flex items-start gap-2.5 text-sm font-medium text-[#111111]">
                  <CheckCircle2 className="w-4 h-4 text-[#0A0A0A] shrink-0 mt-0.5" />
                  <span>{unit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border-3 border-[#0A0A0A] brutal-shadow-md p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-4">
              <Award className="w-6 h-6 text-[#0A0A0A]" />
              <h2 className="font-display font-extrabold text-2xl uppercase">
                SYARAT &amp; ALUR ASESMEN
              </h2>
            </div>
            <div className="mb-5">
              <div className="font-mono text-xs font-bold uppercase text-[#52525B] mb-2">
                PERSYARATAN PESERTA
              </div>
              <ul className="space-y-2">
                {scheme.prerequisites.map((req) => (
                  <li key={req} className="text-sm font-medium text-[#111111]">
                    • {req}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-mono text-xs font-bold uppercase text-[#52525B] mb-2">
                ALUR ASESMEN
              </div>
              <div className="flex flex-wrap gap-2">
                {scheme.assessmentFlow.map((step) => (
                  <span
                    key={step}
                    className="font-mono text-xs font-bold uppercase bg-[#CCFF00] border-2 border-[#0A0A0A] px-2.5 py-1"
                  >
                    {step}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2.5 mb-6">
            <Layers className="w-6 h-6 text-[#0A0A0A]" />
            <h2 className="font-display font-extrabold text-2xl uppercase">
              SKEMA SERTIFIKASI LAINNYA
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedSchemes.map((item) => (
              <Link
                key={item.id}
                to={`/lsp/${item.id}`}
                className="border-3 border-[#0A0A0A] bg-[#F3F1EC] p-5 brutal-shadow-sm hover:-translate-y-0.5 transition-transform"
              >
                <div className="font-mono text-xs font-bold uppercase text-[#52525B] mb-1">
                  {item.code}
                </div>
                <div className="font-display font-extrabold text-lg uppercase text-[#0A0A0A] mb-2">
                  {item.title}
                </div>
                <div className="font-mono text-xs font-bold uppercase text-[#0A0A0A] inline-flex items-center gap-1">
                  LIHAT DETAIL <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
