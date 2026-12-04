import { ArrowUpRight, Calendar, ChevronDown, GraduationCap, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ACADEMIC_CALENDAR_TIMELINE,
  CAMPUS_LIFE_ITEMS,
  CAMPUS_SPACES,
  SANDBOX_VENTURES,
} from '../../data/campusData';
import { publicApi, type CmsPostItem } from '../../lib/api';

const STUDENT_GALLERY_ITEMS = [
  {
    src: '/images/campus/activity-penalaran.jpg',
    tag: 'PENALARAN & PRESTASI',
    title: 'Kompetisi Karya Ilmiah & Olimpiade Bisnis',
  },
  {
    src: '/images/campus/activity-seni-budaya.jpg',
    tag: 'KESENIAN & KEBUDAYAAN',
    title: 'Pentas Seni Minangkabau & Nusantara',
  },
  {
    src: '/images/campus/activity-kerohanian.jpg',
    tag: 'KEROHANIAN & KARAKTER',
    title: 'Seminar Etika Profesi & Kajian Sivitas',
  },
  {
    src: '/images/campus/activity-sosial-umkm.jpg',
    tag: 'SOSIAL // STIEPI BERDAMPAK',
    title: 'Pendampingan Pembukuan & Digitalisasi UMKM',
  },
  {
    src: '/images/campus/activity-perpustakaan.jpg',
    tag: 'PERPUSTAKAAN & RISET',
    title: 'Ruang Baca Modern & Riset Terapan',
  },
  {
    src: '/images/campus/activity-karir-ukm.jpg',
    tag: 'UKM & PENGEMBANGAN KARIR',
    title: 'Klub Investasi, Kewirausahaan & Career Coaching',
  },
] as const;

const FACILITY_DETAILS = [
  {
    category: 'TENANT & POP-UP',
    title: 'Tenant mahasiswa',
    description: CAMPUS_SPACES[1].description,
    to: '/ecosystem',
  },
  {
    category: 'KAFE & KOPI',
    title: CAMPUS_SPACES[0].name,
    description: CAMPUS_SPACES[0].description,
    to: '/ecosystem/cafe-lab',
  },
  {
    category: 'DISTRO & RETAIL',
    title: SANDBOX_VENTURES[1].title,
    description: SANDBOX_VENTURES[1].description,
    to: '/ecosystem/distro-studio',
  },
  {
    category: 'PITCHING & INVESTASI',
    title: 'STIEPI Investor Day',
    description:
      'Puncak inkubasi semesteran tempat tenant mahasiswa STIEPI Business Lab melakukan pitching bisnis riil di hadapan mentor perbankan, mitra Bank Nagari, dan investor regional Sumatera.',
    to: '/investor-day',
  },
] as const;

export function KehidupanKampusPage() {
  const [agendas, setAgendas] = useState<CmsPostItem[]>([]);
  const [facilitiesOpen, setFacilitiesOpen] = useState(false);

  useEffect(() => {
    void publicApi.listCmsPosts('AGENDA').then((res) => {
      if (res?.data && res.data.length > 0) {
        setAgendas(res.data.slice(0, 4));
      }
    });
  }, []);

  return (
    <div className="bg-white text-[#18181B]">
      <section className="max-w-7xl mx-auto px-6 py-10 sm:px-10 sm:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-10">
          <figure>
            <img
              src="/images/padang-masjid-raya.jpg"
              alt="Masjid Raya Sumatera Barat, salah satu landmark Kota Padang"
              className="aspect-[4/3] w-full object-cover"
            />
            <figcaption className="mt-2 text-[10px] text-zinc-500">
              Foto:{' '}
              <a
                href="https://commons.wikimedia.org/wiki/File:Pemandangan_malam_Masjid_Raya_Sumatera_Barat_20241022.jpg"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                Zahirulnukman / Wikimedia Commons
              </a>{' '}
              ·{' '}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                CC BY-SA 4.0
              </a>
            </figcaption>
          </figure>
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#1D4ED8]">
              STIEPI // PADANG
            </span>
            <h1 className="mt-3 font-display font-extrabold text-3xl uppercase tracking-tight sm:text-5xl">
              Tentang Padang
            </h1>
            <div className="mt-5 max-w-2xl space-y-3 text-sm leading-relaxed text-zinc-700 sm:text-base">
              <p>
                STIE Perbankan Indonesia (STIEPI) berlokasi di Kota Padang, ibu kota Provinsi
                Sumatera Barat di pesisir barat Pulau Sumatera. Padang menjadi pusat pemerintahan,
                perdagangan, dan pendidikan di wilayah ini.
              </p>
              <p>
                Salah satu ikon kota ini adalah Masjid Raya Sumatera Barat, dengan arsitektur modern
                yang mengambil inspirasi dari Rumah Gadang dan atap bergonjong khas Minangkabau.
              </p>
              <p>
                Padang juga memiliki bentang pesisir dan ruang bersejarah seperti Pantai Padang,
                kawasan Muaro, Jembatan Siti Nurbaya, dan Gunung Padang.
              </p>
              <p>
                Budaya Minangkabau hadir dalam keseharian warga, tradisi, serta kuliner seperti
                rendang dan sate Padang. Di tengah dinamika kota ini, STIEPI menyelenggarakan
                pendidikan tinggi dengan fokus pada ilmu ekonomi dan perbankan.
              </p>
            </div>
            <Link
              to="/kehidupan-kampus/padang"
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-3 text-xs font-bold text-white transition-colors hover:bg-blue-700"
            >
              Jelajahi Kehidupan di Padang <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#18181B] py-12 text-white sm:py-16">
        <div className="max-w-7xl mx-auto grid items-center gap-8 px-6 sm:px-10 lg:grid-cols-2 lg:gap-12">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-300">
              FASILITAS KAMPUS
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold uppercase sm:text-4xl">
              Fasilitas Unggulan
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300">
              {CAMPUS_LIFE_ITEMS[2].desc}
            </p>
            <button
              type="button"
              aria-expanded={facilitiesOpen}
              aria-controls="campus-facility-details"
              onClick={() => setFacilitiesOpen((open) => !open)}
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
            >
              {facilitiesOpen ? 'Tutup detail' : 'Selengkapnya'}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${facilitiesOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
          <img
            src={STUDENT_GALLERY_ITEMS[5].src}
            alt={STUDENT_GALLERY_ITEMS[5].title}
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
        {facilitiesOpen && (
          <div
            id="campus-facility-details"
            className="max-w-7xl mx-auto mt-10 grid gap-4 px-6 sm:grid-cols-2 sm:px-10 lg:grid-cols-4"
          >
            {FACILITY_DETAILS.map((facility) => (
              <article
                key={facility.category}
                className="flex flex-col rounded-xl bg-white p-5 text-[#18181B]"
              >
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                  {facility.category}
                </span>
                <h3 className="mt-2 font-display text-lg font-bold">{facility.title}</h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-zinc-600">
                  {facility.description}
                </p>
                <Link
                  to={facility.to}
                  className="mt-4 inline-flex items-center gap-1 self-start font-mono text-[10px] font-bold uppercase tracking-wider underline underline-offset-4"
                >
                  Lihat detail <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Organisasi & Kalender */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#1D4ED8]" />
              <h2 className="font-display font-extrabold text-2xl uppercase">
                Organisasi, Lab &amp; Pengabdian
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CAMPUS_LIFE_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-zinc-200 bg-[#F7F5F0] p-5 space-y-2"
                >
                  <span className="inline-block font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#18181B] text-white">
                    {item.tag}
                  </span>
                  <h3 className="font-display font-bold text-base">{item.title}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-[#F7F5F0] border border-zinc-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="font-display font-extrabold text-lg uppercase">
                  Kalender &amp; Agenda Akademik
                </h2>
              </div>
              <Link
                to="/berita"
                className="font-mono text-[11px] font-bold uppercase underline underline-offset-4"
              >
                Detail →
              </Link>
            </div>

            <div className="space-y-2.5">
              {(agendas.length > 0
                ? agendas.map((ag) => ({
                    date: ag.eventDate
                      ? new Date(ag.eventDate).toLocaleDateString('id-ID')
                      : new Date(ag.publishedAt).toLocaleDateString('id-ID'),
                    title: ag.judul,
                  }))
                : ACADEMIC_CALENDAR_TIMELINE.map((c) => ({
                    date: c.period,
                    title: c.title,
                  }))
              ).map((ev) => (
                <div
                  key={`${ev.date}-${ev.title}`}
                  className="p-3.5 rounded-xl bg-white border border-zinc-200"
                >
                  <div className="font-mono text-[11px] font-bold text-[#1D4ED8]">{ev.date}</div>
                  <div className="text-xs font-semibold text-[#18181B] mt-0.5">{ev.title}</div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-zinc-200 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-zinc-600">
                <GraduationCap className="w-4 h-4 text-[#1D4ED8]" />
                Verifikasi QR Sertifikat
              </span>
              <Link to="/verify" className="font-semibold text-[#1D4ED8] hover:underline">
                Buka Cek QR →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Galeri Aktivitas Mahasiswa */}
      <section className="bg-[#F7F5F0] border-t border-zinc-200 py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white border border-zinc-200 mb-3">
                GALERI AKTIVITAS MAHASISWA
              </span>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
                Atmosfer Akademik, Seni &amp; Pengabdian
              </h2>
            </div>
            <Link
              to="/pmb"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider underline underline-offset-4"
            >
              Gabung Mahasiswa Baru <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {STUDENT_GALLERY_ITEMS.map((item) => (
              <div
                key={item.tag}
                className="relative h-64 rounded-2xl overflow-hidden border border-zinc-200 group"
              >
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#93C5FD]">
                    {item.tag}
                  </div>
                  <div className="font-display font-bold text-sm leading-snug mt-0.5">
                    {item.title}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
