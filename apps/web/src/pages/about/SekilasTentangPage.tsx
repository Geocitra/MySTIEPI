import { Award, CheckCircle2, History, ShieldCheck, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CAMPUS_INFO, CHAIRMAN_GREETING, LOGO_MEANINGS } from '../../data/campusData';

const HISTORY_TIMELINE = [
  {
    year: '1990-an',
    title: 'Akar LDKP & PBDP Bank Nagari',
    desc: 'Cikal bakal STIEPI lahir dari kebutuhan penguatan SDM perbankan dan keuangan daerah di Sumatera Barat melalui Lembaga Pendidikan & Pengembangan Perbankan.',
  },
  {
    year: '2000',
    title: 'Pendirian Resmi STIEPI Padang',
    desc: 'Resmi berdiri sebagai Sekolah Tinggi Ilmu Ekonomi Perbankan Indonesia berdasarkan SK Mendiknas RI No. 76/D/0/2000.',
  },
  {
    year: '2018–2023',
    title: 'Akreditasi LAMEMBA & Penguatan Kurikulum Terapan',
    desc: 'Program Studi S1 Manajemen dan S1 Akuntansi terakreditasi resmi LAMEMBA dengan penguatan laboratorium Mini Bank dan praktik UMKM.',
  },
  {
    year: '2025–2026',
    title: 'Transformasi Digital MySTIEPI & Pelatihan Hub',
    desc: 'Integrasi portal akademik MySTIEPI LMS, Tutorial Online (Tuton), dan sertifikasi kompetensi profesi BNSP sebagai standar kelulusan.',
  },
];

export function SekilasTentangPage() {
  return (
    <div className="bg-white text-[#18181B]">
      {/* Hero Header */}
      <section className="bg-[#18181B] text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 text-blue-300">
              TENTANG KAMI // SEKILAS STIEPI PADANG
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight">
              Sekolah Tinggi Ilmu Ekonomi Perbankan Indonesia
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
              {CHAIRMAN_GREETING.body}
            </p>
          </div>
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <img
              src="/images/real/stiepi-gedung.jpg"
              alt="Gedung Kampus STIEPI Padang"
              className="w-full max-w-sm aspect-video object-cover rounded-2xl border border-white/15 shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Sejarah */}
      <section className="max-w-7xl mx-auto px-6 py-16 space-y-8">
        <div className="flex items-center gap-2.5">
          <History className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            Sejarah &amp; Rekam Jejak
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {HISTORY_TIMELINE.map((item) => (
            <div
              key={item.year}
              className="p-6 rounded-2xl bg-[#F7F5F0] border border-zinc-200 space-y-2"
            >
              <div className="font-mono text-sm font-extrabold text-[#1D4ED8]">{item.year}</div>
              <h3 className="font-display font-bold text-base text-[#18181B]">{item.title}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Visi, Misi & Tujuan */}
      <section className="bg-[#F7F5F0] border-y border-zinc-200 py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-[#18181B] text-white rounded-3xl p-8 flex flex-col justify-between space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-blue-300 mb-3">
                <Target className="w-4 h-4" /> VISI INSTITUSI
              </div>
              <p className="font-display font-bold text-xl sm:text-2xl leading-snug">
                &ldquo;Menjadi perguruan tinggi ekonomi dan perbankan yang unggul, profesional,
                adaptif terhadap transformasi digital, dan berdaya saing nasional pada tahun
                2030.&rdquo;
              </p>
            </div>
            <div className="font-mono text-xs text-zinc-400">
              {CAMPUS_INFO.officialName} • Padang, Sumatera Barat
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-3xl p-8 space-y-5">
            <h2 className="font-display font-extrabold text-xl uppercase">Misi &amp; Tujuan</h2>
            <ul className="space-y-3 text-sm text-zinc-700">
              {[
                'Menyelenggarakan pendidikan tinggi S1 Manajemen dan S1 Akuntansi berbasis kompetensi industri perbankan, keuangan, dan bisnis digital.',
                'Mengintegrasikan pembelajaran tatap muka, hybrid, dan Tutorial Online (Tuton) dengan praktik langsung di Mini Bank & Laboratorium Bisnis.',
                'Melaksanakan penelitian terapan dan pengabdian kepada masyarakat (STIEPI Berdampak) untuk mendorong kemandirian UMKM di Sumatera Barat.',
                'Membekali setiap lulusan dengan sertifikasi kompetensi profesi BNSP melalui Lembaga Sertifikasi Profesi (LSP) dan jejaring industri.',
              ].map((misi) => (
                <li key={misi} className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-1" />
                  <span>{misi}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Makna Lambang & Keunggulan */}
      <section className="max-w-7xl mx-auto px-6 py-16 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 flex flex-col items-center text-center p-8 rounded-3xl bg-[#F7F5F0] border border-zinc-200">
            <img
              src="/images/real/stiepi-logo.jpg"
              alt="Lambang Resmi STIEPI Padang"
              className="w-36 h-36 object-contain rounded-2xl bg-white p-3 border border-zinc-200 shadow-xs"
            />
            <div className="font-display font-extrabold text-lg uppercase mt-4">
              Makna Lambang STIEPI
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Identitas filosofis Sekolah Tinggi Ilmu Ekonomi Perbankan Indonesia.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {LOGO_MEANINGS.map((item) => (
              <div
                key={item.symbol}
                className="p-5 rounded-2xl border border-zinc-200 bg-white space-y-1.5"
              >
                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#1D4ED8]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {item.symbol}
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">{item.meaning}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-6 rounded-2xl bg-blue-50 border border-blue-200">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-[#1D4ED8] shrink-0" />
            <div>
              <div className="font-display font-bold text-sm text-[#18181B]">
                Ingin melihat struktur pimpinan, fakta angka, atau tur kampus 360°?
              </div>
              <div className="text-xs text-zinc-600">
                Jelajahi halaman Pimpinan Institusi, Fakta &amp; Angka, dan Virtual Tour STIEPI.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/tentang/pimpinan"
              className="px-4 py-2 rounded-full bg-[#18181B] text-white text-xs font-bold hover:bg-zinc-800"
            >
              Struktur &amp; Pimpinan
            </Link>
            <Link
              to="/tentang/tur-kampus"
              className="px-4 py-2 rounded-full bg-[#1D4ED8] text-white text-xs font-bold hover:bg-blue-700"
            >
              Virtual Tour 360°
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
