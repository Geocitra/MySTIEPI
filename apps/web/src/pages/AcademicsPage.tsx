import {
  ArrowUpRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  Newspaper,
  Quote,
  ShieldCheck,
} from 'lucide-react';
import { ProgramsSection } from '../components/sections/ProgramsSection';
import {
  CAMPUS_INFO,
  CAMPUS_NEWS,
  CAMPUS_UNITS,
  CHAIRMAN_GREETING,
  GRADUATE_PROFILES,
  LOGO_MEANINGS,
  OFFICIAL_SERVICES,
  REAL_CAMPUS_GALLERY,
} from '../data/campusData';
import type { ModalContextData } from '../types/campus';

interface AcademicsPageProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function AcademicsPage({ onOpenModal }: AcademicsPageProps) {
  return (
    <>
      <ProgramsSection onOpenModal={onOpenModal} />

      {/* Sambutan Ketua & Profil Lulusan Resmi */}
      <section className="py-16 sm:py-20 bg-[#F3F1EC] border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="bg-[#CCFF00] border-3 border-[#0A0A0A] brutal-shadow-lg p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-2.5 py-1 mb-4">
              <Quote className="w-3.5 h-3.5" />
              {CHAIRMAN_GREETING.title}
            </div>
            <p className="text-base sm:text-xl font-medium leading-relaxed text-[#0A0A0A]">
              &ldquo;{CHAIRMAN_GREETING.body}&rdquo;
            </p>
            <div className="mt-4 font-mono text-xs font-bold uppercase">
              — KETUA {CAMPUS_INFO.officialName.toUpperCase()}
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-2.5 py-1 mb-3">
              <Award className="w-3.5 h-3.5" />
              PROFIL LULUSAN RESMI (STIEPI.AC.ID)
            </div>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase mb-6">
              KOMPETENSI LULUSAN MANAJEMEN &amp; AKUNTANSI
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {GRADUATE_PROFILES.map((item) => (
                <article
                  key={`${item.program}-${item.role}`}
                  className="bg-white border-3 border-[#0A0A0A] brutal-shadow p-5 flex flex-col justify-between"
                >
                  <div>
                    <span
                      className={`inline-block font-mono text-[11px] font-bold uppercase px-2 py-0.5 border-2 border-[#0A0A0A] mb-3 ${
                        item.program === 'S1 Manajemen'
                          ? 'bg-[#CCFF00] text-[#0A0A0A]'
                          : 'bg-[#1D4ED8] text-white'
                      }`}
                    >
                      {item.program}
                    </span>
                    <h3 className="font-display font-extrabold text-lg uppercase mb-3">
                      {item.role}
                    </h3>
                    <ul className="space-y-2 text-sm text-[#0A0A0A]/85">
                      {item.competencies.map((comp) => (
                        <li key={comp} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{comp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sejarah, Yayasan, Makna Logo, Visi & Misi Resmi */}
      <section className="py-16 sm:py-20 bg-white border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow p-6 sm:p-8 space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-2.5 py-1">
              <Building2 className="w-3.5 h-3.5" />
              IDENTITAS &amp; SEJARAH RESMI
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
              {CAMPUS_INFO.officialName}
            </h2>
            <p className="font-mono text-xs font-bold text-[#FF4D00]">
              BERDIRI {CAMPUS_INFO.foundedDate.toUpperCase()} • {CAMPUS_INFO.skNumber}
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[#0A0A0A]/85">
              {CAMPUS_INFO.historySummary}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-[#CCFF00] border-2 border-[#0A0A0A]">
                <div className="font-display font-extrabold text-2xl">24x</div>
                <div className="font-mono text-[11px] font-bold uppercase">WISUDA TERLAKSANA</div>
              </div>
              <div className="p-3 bg-[#FF4D00] text-white border-2 border-[#0A0A0A]">
                <div className="font-display font-extrabold text-2xl">800+</div>
                <div className="font-mono text-[11px] font-bold uppercase">ALUMNI TERSEBAR</div>
              </div>
            </div>
            <div className="p-4 bg-white border-2 border-[#0A0A0A] font-mono text-xs">
              <strong>YAYASAN PENGELOLA:</strong> {CAMPUS_INFO.foundation}
            </div>
            <div className="p-4 bg-white border-2 border-[#0A0A0A] space-y-3">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#1D4ED8]">
                <ShieldCheck className="w-4 h-4" />
                MAKNA LAMBANG STIEPI
              </div>
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <img
                  src="/images/real/stiepi-logo.jpg"
                  alt="Lambang Resmi STIE Perbankan Indonesia"
                  className="w-36 h-36 object-contain bg-white border-2 border-[#0A0A0A] p-1 shrink-0"
                />
                <ul className="space-y-1 text-xs font-mono">
                  {LOGO_MEANINGS.map((item) => (
                    <li key={item.symbol}>
                      <strong>{item.symbol}:</strong> {item.meaning}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#0A0A0A] text-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow p-6 sm:p-8 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#CCFF00] text-[#0A0A0A] px-2.5 py-1">
              <BookOpen className="w-3.5 h-3.5" />
              VISI &amp; MISI INSTITUSI
            </div>
            <div>
              <div className="font-mono text-xs font-bold text-[#CCFF00] uppercase mb-1">
                VISI 2029
              </div>
              <p className="font-display font-bold text-lg sm:text-xl leading-snug">
                &ldquo;{CAMPUS_INFO.vision2029}&rdquo;
              </p>
            </div>
            <div>
              <div className="font-mono text-xs font-bold text-[#CCFF00] uppercase mb-2">
                MISI STIEPI
              </div>
              <ul className="space-y-2.5 text-sm text-[#F3F1EC]/90">
                {CAMPUS_INFO.missions.map((mission) => (
                  <li key={mission} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#CCFF00]" />
                    <span>{mission}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Berita & Kegiatan Kampus Asli */}
      <section className="py-16 sm:py-20 bg-[#F3F1EC] border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase bg-[#FF4D00] text-white px-2.5 py-1 mb-3 border-2 border-[#0A0A0A]">
              <Newspaper className="w-3.5 h-3.5" />
              BERITA &amp; KEGIATAN KAMPUS (STIEPI.AC.ID)
            </div>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase mb-8">
              KABAR TERBARU &amp; PENGABDIAN MASYARAKAT
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CAMPUS_NEWS.map((news) => (
                <a
                  key={news.id}
                  href={news.href}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white border-3 border-[#0A0A0A] brutal-shadow p-6 flex flex-col justify-between hover:bg-[#CCFF00] transition-colors group"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs font-bold mb-3">
                      <span className="bg-[#0A0A0A] text-[#CCFF00] px-2 py-0.5">
                        {news.category}
                      </span>
                      <span>{news.date}</span>
                    </div>
                    <h3 className="font-display font-extrabold text-xl uppercase mb-2 leading-snug">
                      {news.title}
                    </h3>
                    <p className="text-sm text-[#0A0A0A]/85 leading-relaxed mb-4">
                      {news.summary}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase underline decoration-2">
                    BACA DI STIEPI.AC.ID <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </a>
              ))}
            </div>
          </div>

          <div>
            <span className="inline-block font-mono text-xs font-bold uppercase bg-[#1D4ED8] text-white px-2.5 py-1 mb-3 border-2 border-[#0A0A0A]">
              LAYANAN AKADEMIK &amp; KEMAHASISWAAN
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase mb-8">
              PORTAL &amp; EKOSISTEM DIGITAL STIEPI
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {OFFICIAL_SERVICES.map((svc) => (
                <a
                  key={svc.code}
                  href={svc.href}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white border-3 border-[#0A0A0A] brutal-shadow p-5 flex flex-col justify-between hover:bg-[#CCFF00] transition-colors group"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs font-bold mb-3">
                      <span>{svc.code}</span>
                      <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                    <h3 className="font-display font-extrabold text-xl uppercase mb-2">
                      {svc.name}
                    </h3>
                    <p className="text-sm text-[#0A0A0A]/85 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <div>
            <span className="inline-block font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-2.5 py-1 mb-3 border-2 border-[#0A0A0A]">
              UNIT &amp; BIRO PELAYANAN KAMPUS
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase mb-8">
              STRUKTUR UNIT OPERASIONAL STIEPI
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {CAMPUS_UNITS.map((unit) => (
                <div
                  key={unit.code}
                  className="bg-white border-3 border-[#0A0A0A] brutal-shadow p-5 flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block font-mono text-[11px] font-bold bg-[#CCFF00] text-[#0A0A0A] px-2 py-0.5 mb-2">
                      {unit.code}
                    </span>
                    <h3 className="font-display font-extrabold text-base uppercase mb-2">
                      {unit.name}
                    </h3>
                    <p className="text-xs text-[#0A0A0A]/80 leading-relaxed">{unit.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Galeri Foto Kampus Asli dari stiepi.ac.id */}
      <section className="py-16 sm:py-20 bg-white border-b-3 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <span className="inline-block font-mono text-xs font-bold uppercase bg-[#0A0A0A] text-[#CCFF00] px-2.5 py-1 mb-3">
            DOKUMENTASI ASLI // STIEPI.AC.ID
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase mb-8">
            POTRET KAMPUS &amp; KEGIATAN MAHASISWA DI PADANG
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {REAL_CAMPUS_GALLERY.map((photo) => (
              <figure
                key={photo.id}
                className="bg-[#F3F1EC] border-3 border-[#0A0A0A] brutal-shadow overflow-hidden group"
              >
                <div className="h-52 border-b-3 border-[#0A0A0A] overflow-hidden bg-[#0A0A0A]">
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <figcaption className="p-4">
                  <div className="font-display font-extrabold text-sm uppercase mb-1">
                    {photo.title}
                  </div>
                  <p className="font-mono text-xs text-[#0A0A0A]/80">{photo.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
