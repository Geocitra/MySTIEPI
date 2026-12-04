import { ArrowUpRight, Award, Calendar, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ACADEMIC_CALENDAR_TIMELINE,
  CAMPUS_FACTS,
  CAMPUS_LIFE_ITEMS,
  CAMPUS_TRUST_BADGES,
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

export function BenchmarkShowcaseSection() {
  const [agendas, setAgendas] = useState<CmsPostItem[]>([]);

  useEffect(() => {
    void publicApi.listCmsPosts('AGENDA').then((res) => {
      if (res?.data && res.data.length > 0) {
        setAgendas(res.data.slice(0, 4));
      }
    });
  }, []);

  return (
    <div className="bg-white text-[#18181B]">
      {/* 1. Fakta & Angka + Keunggulan Institusi (Benchmark Telkom University) */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-zinc-200 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-[#18181B] text-white mb-2">
              FAKTA, AKREDITASI &amp; KEUNGGULAN
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight">
              Kredibilitas Akademik &amp; Rekam Jejak STIEPI
            </h2>
          </div>
          <Link
            to="/unduh"
            className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider underline underline-offset-4 hover:text-zinc-600"
          >
            Unduh SK Akreditasi &amp; AMI <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {CAMPUS_FACTS.map((fact) => (
            <div
              key={fact.label}
              className="bg-[#18181B] text-white rounded-2xl p-6 space-y-1.5"
            >
              <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#60A5FA]">
                {fact.value}
              </div>
              <div className="font-mono text-xs font-bold uppercase tracking-wider">
                {fact.label}
              </div>
              <p className="text-xs text-zinc-400">{fact.detail}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CAMPUS_TRUST_BADGES.map((badge) => (
            <div
              key={badge.title}
              className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 space-y-2"
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#1D4ED8]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{badge.code}</span>
              </div>
              <h3 className="font-display font-bold text-base">{badge.title}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">{badge.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Highlight Jalur Beasiswa & PMB (Benchmark UNIKOM & Tel-U) */}
      <section className="bg-[#1D4ED8] text-white py-14 px-6">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-white/15">
              <GraduationCap className="w-3.5 h-3.5" /> JALUR ADMISI &amp; BEASISWA STIEPI 2026
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl uppercase leading-tight">
              Tersedia Jalur Reguler, Kelas Karyawan &amp; Beasiswa Prestasi
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
              Pendaftaran online terintegrasi, unggah berkas langsung, pembayaran transparan, dan
              pelacakan status kelulusan hingga penerbitan NIM resmi.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/pmb"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#18181B] font-mono text-xs font-bold uppercase hover:bg-[#F4F1EA]"
            >
              Daftar PMB &amp; Beasiswa <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              to="/prodi/manajemen"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/60 text-white font-mono text-xs font-bold uppercase hover:bg-white/10"
            >
              Lihat Kurikulum Prodi
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Kehidupan Kampus, STIEPI Berdampak & Kalender Akademik (Benchmark UNIKOM & Tel-U) */}
      <section className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-2xl uppercase tracking-tight">
              Kehidupan Kampus &amp; STIEPI Berdampak
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CAMPUS_LIFE_ITEMS.map((item) => (
              <div
                key={item.title}
                className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 space-y-2"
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

        <div className="lg:col-span-5 bg-[#F7F5F0] border border-zinc-200 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#1D4ED8]" />
              <h2 className="font-display font-extrabold text-lg uppercase">
                Kalender &amp; Agenda Akademik
              </h2>
            </div>
            <Link to="/berita" className="font-mono text-[11px] font-bold underline">
              Detail →
            </Link>
          </div>

          <div className="space-y-3">
            {agendas.length > 0
              ? agendas.map((ag) => (
                  <Link
                    key={ag.id}
                    to={`/berita/${ag.slug}`}
                    className="block bg-white border border-zinc-200 rounded-xl p-3.5 hover:border-[#18181B]"
                  >
                    <div className="font-mono text-[10px] font-bold text-[#1D4ED8] uppercase">
                      {ag.eventDate
                        ? new Date(ag.eventDate).toLocaleDateString('id-ID')
                        : 'AGENDA KAMPUS'}
                    </div>
                    <div className="font-bold text-xs mt-0.5">{ag.judul}</div>
                  </Link>
                ))
              : ACADEMIC_CALENDAR_TIMELINE.map((ev) => (
                  <div
                    key={ev.title}
                    className="bg-white border border-zinc-200 rounded-xl p-3.5"
                  >
                    <div className="font-mono text-[10px] font-bold text-[#1D4ED8] uppercase">
                      {ev.period}
                    </div>
                    <div className="font-bold text-xs mt-0.5">{ev.title}</div>
                  </div>
                ))}
          </div>

          <div className="pt-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-zinc-600">
              <Award className="w-4 h-4 text-[#1D4ED8]" /> Verifikasi QR Sertifikat
            </span>
            <Link to="/verify" className="font-mono font-bold text-[#1D4ED8] hover:underline">
              Buka Cek QR →
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Galeri Kegiatan Mahasiswa & Kehidupan Kampus (Benchmark Tel-U & UNIKOM) */}
      <section className="max-w-7xl mx-auto px-6 pb-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-block font-mono text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-[#F7F5F0] border border-zinc-300 mb-2">
              GALERI KEGIATAN MAHASISWA
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight">
              Dokumentasi Kampus, UKM &amp; Pengabdian UMKM
            </h2>
          </div>
          <Link
            to="/academics"
            className="text-xs font-bold uppercase tracking-wider underline underline-offset-4 hover:text-zinc-600"
          >
            Lihat Profil Kampus →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {STUDENT_GALLERY_ITEMS.map((item) => (
            <article
              key={item.title}
              className="group relative aspect-video rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-200"
            >
              <img
                src={item.src}
                alt={item.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                <span className="inline-block font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#1D4ED8] text-white">
                  {item.tag}
                </span>
                <h3 className="font-display font-bold text-base leading-snug">{item.title}</h3>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
