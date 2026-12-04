import { ArrowLeft, ArrowUpRight, BookOpen, CheckCircle2, Users } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { BrutalButton } from '../components/ui/BrutalButton';
import { SANDBOX_VENTURES } from '../data/campusData';
import type { ModalContextData } from '../types/campus';
import { ACCENT_STYLES } from '../utils/accentStyles';

interface ProjectDetailPageProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function ProjectDetailPage({ onOpenModal }: ProjectDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const venture = SANDBOX_VENTURES.find((item) => item.id === id);

  if (!venture) {
    return <Navigate to="/ecosystem" replace />;
  }

  const style = ACCENT_STYLES[venture.accent];
  const otherVentures = SANDBOX_VENTURES.filter((item) => item.id !== venture.id).slice(0, 3);

  return (
    <>
      <section className="py-12 sm:py-16 bg-[#F3F1EC] border-b-3 border-[#0A0A0A] brutal-grid-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <Link
            to="/ecosystem"
            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-white border-2 border-[#0A0A0A] px-3 py-1.5 brutal-shadow-sm hover:bg-[#CCFF00] mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            KEMBALI KE ECOSYSTEM
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="bg-[#0A0A0A] text-[#CCFF00] font-mono text-xs font-bold uppercase px-3 py-1">
                  {venture.code}
                </span>
                <span
                  className={`font-mono text-xs font-bold uppercase px-3 py-1 border-2 border-[#0A0A0A] ${style.badge}`}
                >
                  {venture.status}
                </span>
              </div>

              <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase leading-none">
                {venture.title}
              </h1>
              <p className="font-mono text-sm sm:text-base font-bold text-[#FF4D00]">
                {venture.tagline}
              </p>
              <p className="text-base sm:text-lg leading-relaxed text-[#0A0A0A]/85 bg-white border-2 border-[#0A0A0A] p-5 brutal-shadow-sm">
                {venture.description}
              </p>

              <div className="flex flex-wrap gap-2">
                {venture.skillsLearned.map((skill) => (
                  <span
                    key={skill}
                    className="font-mono text-xs font-bold uppercase bg-[#CCFF00] border-2 border-[#0A0A0A] px-3 py-1"
                  >
                    #{skill}
                  </span>
                ))}
              </div>

              <div className="pt-2">
                <BrutalButton
                  variant="lime"
                  size="lg"
                  onClick={() =>
                    onOpenModal({ intent: 'visit', subjectTitle: `Gabung Track: ${venture.title}` })
                  }
                >
                  AJUKAN / GABUNG TRACK INI
                  <ArrowUpRight className="w-5 h-5" />
                </BrutalButton>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="border-3 border-[#0A0A0A] brutal-shadow-lg bg-[#0A0A0A] overflow-hidden">
                <img
                  src={venture.imageUrl}
                  alt={venture.imageAlt}
                  className="w-full h-72 sm:h-80 object-cover"
                />
                <div className="p-4 bg-[#0A0A0A] text-[#F3F1EC] font-mono text-xs flex items-center justify-between">
                  <span>{venture.metricsLabel}</span>
                  <span className="text-[#CCFF00]">STIEPI SANDBOX</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 bg-white border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow p-6 sm:p-7">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-2.5 py-1 mb-4">
              <BookOpen className="w-3.5 h-3.5" />
              MATERI &amp; AKTIVITAS PROYEK
            </div>
            <ul className="space-y-3">
              {venture.detailedModules.map((mod) => (
                <li key={mod} className="flex items-start gap-2.5 text-sm sm:text-base font-medium">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#1D4ED8]" />
                  <span>{mod}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[#0A0A0A] text-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow p-6 sm:p-7">
              <div className="font-mono text-xs font-bold uppercase text-[#CCFF00] mb-3">
                TARGET OUTPUT MAHASISWA
              </div>
              <ul className="space-y-2.5 text-sm sm:text-base">
                {venture.expectedOutcomes.map((out) => (
                  <li key={out} className="flex items-start gap-2">
                    <span className="text-[#CCFF00] font-bold">→</span>
                    <span>{out}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#CCFF00] border-3 border-[#0A0A0A] brutal-shadow p-5 flex items-start gap-3">
              <Users className="w-6 h-6 shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-xs font-bold uppercase mb-1">
                  DUKUNGAN MENTOR &amp; EKOSISTEM
                </div>
                <p className="text-sm font-medium">{venture.mentorSupport}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 bg-[#F3F1EC] border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display font-extrabold text-2xl uppercase mb-6">
            EKSPLORASI TRACK PROYEK LAINNYA
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {otherVentures.map((item) => (
              <Link
                key={item.id}
                to={`/ecosystem/${item.id}`}
                className="bg-white border-3 border-[#0A0A0A] brutal-shadow p-5 hover:bg-[#CCFF00] transition-colors block"
              >
                <div className="font-mono text-xs font-bold mb-1">{item.code}</div>
                <div className="font-display font-extrabold text-lg uppercase mb-2">
                  {item.title}
                </div>
                <p className="text-xs font-mono text-[#0A0A0A]/80">{item.tagline}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
