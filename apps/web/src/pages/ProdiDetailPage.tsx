import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Download,
  GraduationCap,
} from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ACADEMIC_PROGRAMS, CAMPUS_INFO } from '../data/campusData';

interface ProdiExtraSpec {
  slug: string;
  programId: string;
  gelar: string;
  sks: string;
  lamaStudi: string;
  bannerUrl: string;
  visi: string;
  misi: string[];
  kurikulumHighlights: Array<{ semester: string; fokus: string; matkul: string[] }>;
}

const PRODI_SPECS: Record<string, ProdiExtraSpec> = {
  manajemen: {
    slug: 'manajemen',
    programId: 's1-manajemen',
    gelar: 'Sarjana Manajemen (S.M.)',
    sks: '144 SKS',
    lamaStudi: '8 Semester (3.5 – 4 Tahun)',
    bannerUrl: '/images/saturdays/split-right.jpg',
    visi: 'Menjadi Program Studi S1 Manajemen yang unggul di Wilayah Sumatera dalam bidang manajemen keuangan, perbankan, dan kewirausahaan berbasis praktik bisnis nyata pada tahun 2029.',
    misi: [
      'Menyelenggarakan pendidikan manajemen berbasis KKNI yang memadukan teori, studi kasus perbankan, dan eksekusi proyek Business Lab.',
      'Mengembangkan riset terapan di bidang manajemen pemasaran, SDM, keuangan, dan transformasi bisnis UMKM.',
      'Membekali setiap lulusan dengan minimal 2 sertifikasi kompetensi profesional (LSP/BNSP & Industry Vendor).',
    ],
    kurikulumHighlights: [
      {
        semester: 'Semester 1 – 2',
        fokus: 'Fondasi Bisnis, Ekonomi & Perbankan',
        matkul: ['Pengantar Bisnis & Manajemen', 'Ekonomi Mikro & Makro', 'Akuntansi Pengantar', 'Dasar-Dasar Perbankan'],
      },
      {
        semester: 'Semester 3 – 4',
        fokus: 'Operasional, Pemasaran & Keuangan',
        matkul: ['Manajemen Keuangan', 'Manajemen Pemasaran Digital', 'Manajemen SDM', 'Perilaku Konsumen & Brand'],
      },
      {
        semester: 'Semester 5 – 6',
        fokus: 'Business Lab, Analis Kredit & Sertifikasi',
        matkul: ['Manajemen Perbankan & Kredit', 'Studi Kelayakan Bisnis', 'Praktikum Business Lab (Tenant)', 'Persiapan Sertifikasi BNSP'],
      },
      {
        semester: 'Semester 7 – 8',
        fokus: 'Magang Industri, Investor Day & Skripsi',
        matkul: ['Manajemen Strategik', 'Magang Perbankan / Korporasi', 'STIEPI Investor Day (Pitching)', 'Skripsi / Tugas Akhir Bisnis'],
      },
    ],
  },
  akuntansi: {
    slug: 'akuntansi',
    programId: 's1-akuntansi',
    gelar: 'Sarjana Akuntansi (S.Ak.)',
    sks: '144 SKS',
    lamaStudi: '8 Semester (3.5 – 4 Tahun)',
    bannerUrl: '/images/sandbox-fintech.jpg',
    visi: 'Menjadi Program Studi S1 Akuntansi terkemuka di Wilayah Sumatera yang menghasilkan akuntan, auditor, dan analis keuangan perbankan yang berintegritas dan adaptif teknologi.',
    misi: [
      'Menyelenggarakan pembelajaran akuntansi keuangan, perbankan, audit, dan perpajakan berbasis standar PSAK & KKNI.',
      'Melaksanakan penelitian dan pendampingan tata kelola pembukuan keuangan UMKM serta lembaga keuangan daerah.',
      'Menyiapkan lulusan tersertifikasi kompetensi akuntansi/perpajakan untuk siap bekerja di perbankan, KAP, dan korporasi.',
    ],
    kurikulumHighlights: [
      {
        semester: 'Semester 1 – 2',
        fokus: 'Dasar Akuntansi & Sistem Bisnis',
        matkul: ['Pengantar Akuntansi I & II', 'Matematika Ekonomi & Keuangan', 'Hukum Bisnis & Etika Profesi', 'Pengantar Perbankan'],
      },
      {
        semester: 'Semester 3 – 4',
        fokus: 'Akuntansi Keuangan, Biaya & Pajak',
        matkul: ['Akuntansi Keuangan Menengah', 'Akuntansi Biaya & Manajerial', 'Perpajakan Indonesia', 'Sistem Informasi Akuntansi'],
      },
      {
        semester: 'Semester 5 – 6',
        fokus: 'Auditing, Akuntansi Perbankan & Lab',
        matkul: ['Auditing & Atestasi', 'Akuntansi Perbankan & LKM', 'Analisis Laporan Keuangan', 'Praktikum Audit & Pajak (LSP)'],
      },
      {
        semester: 'Semester 7 – 8',
        fokus: 'Magang KAP/Bank & Riset Akhir',
        matkul: ['Audit Sistem Informasi', 'Magang Industri Keuangan', 'Pendampingan Pembukuan UMKM', 'Skripsi / Riset Akuntansi'],
      },
    ],
  },
};

export function ProdiDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const normalizedSlug = slug?.replace(/^s1-/, '') ?? '';
  const spec = PRODI_SPECS[normalizedSlug];

  if (!spec) {
    return <Navigate to="/academics" replace />;
  }

  const program = ACADEMIC_PROGRAMS.find((p) => p.id === spec.programId);
  if (!program) {
    return <Navigate to="/academics" replace />;
  }

  const otherSlug = normalizedSlug === 'manajemen' ? 'akuntansi' : 'manajemen';
  const otherLabel = normalizedSlug === 'manajemen' ? 'S1 Akuntansi' : 'S1 Manajemen';

  return (
    <div className="bg-white text-[#18181B]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#18181B] text-white border-b border-zinc-200">
        <img
          src={spec.bannerUrl}
          alt={`Program Studi ${program.degree} ${program.name}`}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/30" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 sm:py-24">
          <Link
            to="/academics"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase text-white/80 hover:text-white mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Profil &amp; Prodi
          </Link>

          <div className="block">
            <span className="inline-block bg-[#DC171F] text-white font-mono text-xs font-bold uppercase tracking-[0.2em] px-3 py-1 mb-4">
              {program.accreditation} // {CAMPUS_INFO.shortName} PADANG
            </span>
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight leading-[0.98] max-w-4xl">
            PROGRAM STUDI S1 {program.name}
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl mt-4 leading-relaxed">
            {program.headline} {program.description}
          </p>

          <div className="flex flex-wrap gap-3 mt-8">
            <Link
              to="/pmb"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#18181B] text-xs font-semibold uppercase tracking-wider hover:bg-[#F4F1EA]"
            >
              Daftar S1 {program.name} <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              to="/unduh"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/70 text-white text-xs font-semibold uppercase tracking-wider hover:bg-white/15"
            >
              <Download className="w-4 h-4" /> Unduh SK Akreditasi
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Info Strip */}
      <section className="border-b border-zinc-200 bg-[#F7F5F0]">
        <div className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="font-mono text-zinc-500 uppercase">Gelar Lulusan</div>
            <div className="font-bold text-sm mt-0.5">{spec.gelar}</div>
          </div>
          <div>
            <div className="font-mono text-zinc-500 uppercase">Beban Studi</div>
            <div className="font-bold text-sm mt-0.5">{spec.sks}</div>
          </div>
          <div>
            <div className="font-mono text-zinc-500 uppercase">Masa Studi</div>
            <div className="font-bold text-sm mt-0.5">{spec.lamaStudi}</div>
          </div>
          <div>
            <div className="font-mono text-zinc-500 uppercase">Sertifikasi Wajib</div>
            <div className="font-bold text-sm mt-0.5 text-[#DC171F]">Min. 2 Sertifikat LSP</div>
          </div>
        </div>
      </section>

      {/* Visi Misi & Konsentrasi + Karir */}
      <section className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-zinc-200">
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 sm:p-8 bg-[#F7F5F0] rounded-2xl space-y-3">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#DC171F] uppercase">
              <GraduationCap className="w-4 h-4" /> Visi Program Studi
            </div>
            <p className="text-sm sm:text-base font-medium leading-relaxed">{spec.visi}</p>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl border border-zinc-200 space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#DC171F] uppercase">
              <BookOpen className="w-4 h-4" /> Misi Program Studi
            </div>
            <ul className="space-y-3 text-sm text-zinc-700">
              {spec.misi.map((m) => (
                <li key={m} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#DC171F] shrink-0 mt-0.5" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 sm:p-8 bg-[#F7F5F0] rounded-2xl space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#DC171F] uppercase">
              <Award className="w-4 h-4" /> Peminatan &amp; Fokus Keahlian
            </div>
            <ul className="space-y-2.5 text-sm font-medium">
              {program.tracks.map((tr) => (
                <li key={tr} className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#18181B]" />
                  <span>{tr}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 sm:p-8 bg-[#18181B] text-white rounded-2xl space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#CCFF00] uppercase">
              <Briefcase className="w-4 h-4" /> Prospek Karir Lulusan
            </div>
            <ul className="space-y-2.5 text-sm">
              {program.careerOutputs.map((out) => (
                <li key={out} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#CCFF00] shrink-0" />
                  <span>{out}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Struktur Kurikulum Semester 1-8 */}
      <section className="max-w-7xl mx-auto px-6 py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight">
              STRUKTUR KURIKULUM &amp; PRAKTIK BISNIS
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              Tahapan pembelajaran dari Semester 1 hingga kelulusan dengan portofolio Four Future Assets.
            </p>
          </div>
          <Link
            to={`/prodi/${otherSlug}`}
            className="text-xs font-bold uppercase tracking-wider underline underline-offset-4"
          >
            Lihat Juga {otherLabel} →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {spec.kurikulumHighlights.map((sem) => (
            <div key={sem.semester} className="p-6 bg-[#F7F5F0] rounded-2xl space-y-3">
              <div className="font-mono text-[11px] font-bold text-[#DC171F] uppercase">
                {sem.semester}
              </div>
              <h3 className="font-sans font-bold text-base">{sem.fokus}</h3>
              <ul className="space-y-1.5 text-xs text-zinc-600">
                {sem.matkul.map((mk) => (
                  <li key={mk}>• {mk}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
