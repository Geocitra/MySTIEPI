import { Compass, ExternalLink, MapPin } from 'lucide-react';
import { useState } from 'react';
import {
  Panorama360Viewer,
  type PanoramaHotspot,
} from '../../components/tour/Panorama360Viewer';
import { CAMPUS_INFO } from '../../data/campusData';

interface TourSpot {
  id: string;
  name: string;
  tag: string;
  image: string;
  initialYawDeg: number;
  desc: string;
  hotspots: PanoramaHotspot[];
}

const TOUR_SPOTS: TourSpot[] = [
  {
    id: 'lobby',
    name: 'Lobi Utama & Resepsionis Kampus',
    tag: '360° VR // LOBI UTAMA',
    image: '/images/tour/lobby-360.jpg',
    initialYawDeg: 0,
    desc: 'Area penerimaan mahasiswa baru, layanan informasi akademik ADAK, dan ruang tunggu utama STIEPI Padang di Ulak Karang.',
    hotspots: [
      {
        id: 'hs-lobby-to-minibank',
        yawDeg: 45,
        pitchDeg: -4,
        label: 'Ke Lab Mini Bank →',
        targetSpotId: 'minibank',
      },
      {
        id: 'hs-lobby-to-library',
        yawDeg: -55,
        pitchDeg: -2,
        label: 'Ke Perpustakaan →',
        targetSpotId: 'perpustakaan',
      },
    ],
  },
  {
    id: 'minibank',
    name: 'Mini Bank & Laboratorium Perbankan',
    tag: '360° VR // LAB PERBANKAN',
    image: '/images/tour/minibank-360.jpg',
    initialYawDeg: 10,
    desc: 'Ruang simulasi operasional teller, customer service, analisis kredit, dan sistem informasi akuntansi perbankan.',
    hotspots: [
      {
        id: 'hs-minibank-to-classroom',
        yawDeg: 60,
        pitchDeg: -3,
        label: 'Ke Smart Classroom →',
        targetSpotId: 'kuliah',
      },
      {
        id: 'hs-minibank-to-lobby',
        yawDeg: -140,
        pitchDeg: -5,
        label: '← Kembali ke Lobi Utama',
        targetSpotId: 'lobby',
      },
    ],
  },
  {
    id: 'perpustakaan',
    name: 'Perpustakaan & Ruang Baca Digital',
    tag: '360° VR // DIGITAL LIBRARY',
    image: '/images/tour/library-360.jpg',
    initialYawDeg: -15,
    desc: 'Koleksi literatur manajemen, akuntansi, perbankan syariah/konvensional, serta terminal akses Ruang Baca Virtual.',
    hotspots: [
      {
        id: 'hs-lib-to-classroom',
        yawDeg: 50,
        pitchDeg: -3,
        label: 'Ke Smart Classroom →',
        targetSpotId: 'kuliah',
      },
      {
        id: 'hs-lib-to-lobby',
        yawDeg: -135,
        pitchDeg: -4,
        label: '← Kembali ke Lobi Utama',
        targetSpotId: 'lobby',
      },
    ],
  },
  {
    id: 'kuliah',
    name: 'Ruang Kuliah Hybrid & Smart Classroom',
    tag: '360° VR // SMART CLASSROOM',
    image: '/images/tour/classroom-360.jpg',
    initialYawDeg: 0,
    desc: 'Ruang perkuliahan interaktif yang mendukung pembelajaran tatap muka sekaligus siaran langsung Tutorial Webinar (Tuweb).',
    hotspots: [
      {
        id: 'hs-class-to-minibank',
        yawDeg: -65,
        pitchDeg: -4,
        label: '← Ke Lab Mini Bank',
        targetSpotId: 'minibank',
      },
      {
        id: 'hs-class-to-lib',
        yawDeg: 75,
        pitchDeg: -3,
        label: 'Ke Perpustakaan →',
        targetSpotId: 'perpustakaan',
      },
    ],
  },
];

const CAMPUS_MAP_ZONES = [
  { code: 'A', name: 'Gedung Rektorat, ADAK & Layanan PMB', floor: 'Lantai 1' },
  { code: 'B', name: 'Laboratorium Mini Bank & Akuntansi Komputer', floor: 'Lantai 2' },
  { code: 'C', name: 'Ruang Kuliah S1 Manajemen & Akuntansi', floor: 'Lantai 2–3' },
  { code: 'D', name: 'Perpustakaan, Ruang Senat & Pusat LSP BNSP', floor: 'Lantai 3' },
  { code: 'E', name: 'Student Lounge, Kantin & Area Parkir Terpadu', floor: 'Area Halaman' },
];

export function TurKampusPage() {
  const [spotId, setSpotId] = useState<string>(TOUR_SPOTS[0].id);
  const spot = TOUR_SPOTS.find((s) => s.id === spotId) ?? TOUR_SPOTS[0];

  return (
    <div className="bg-white text-[#18181B]">
      <section className="bg-[#18181B] text-white py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-6 space-y-3">
          <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 text-blue-300">
            TUR KAMPUS // VIRTUAL TOUR 360° WEBGL &amp; PETA LOKASI
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight">
            Jelajahi Kampus STIEPI Padang 360°
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 max-w-2xl">
            Putar kamera 360° ke segala arah (kiri, kanan, atas, bawah), zoom dengan scroll roda
            mouse, atau klik titik navigasi di dalam ruangan untuk berpindah fasilitas.
          </p>
        </div>
      </section>

      {/* Spherical WebGL 360° Tour */}
      <section className="max-w-7xl mx-auto px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-2xl uppercase">
              Virtual Tour 360° Interaktif
            </h2>
          </div>
          <span className="font-mono text-[11px] text-zinc-500">
            Tip: Klik hotspot melayang di dalam layar 360° untuk pindah ruangan
          </span>
        </div>

        <Panorama360Viewer
          imageUrl={spot.image}
          title={spot.name}
          tag={spot.tag}
          description={spot.desc}
          initialYawDeg={spot.initialYawDeg}
          hotspots={spot.hotspots}
          onSelectHotspot={(targetId) => setSpotId(targetId)}
        />

        {/* Room Switcher Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TOUR_SPOTS.map((item, idx) => {
            const active = item.id === spot.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSpotId(item.id)}
                className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'border-[#1D4ED8] bg-blue-50/70 shadow-xs'
                    : 'border-zinc-200 bg-[#F7F5F0] hover:bg-zinc-100'
                }`}
              >
                <div className="font-mono text-[10px] font-bold text-[#1D4ED8] uppercase">
                  Ruang 0{idx + 1} • 360°
                </div>
                <div className="font-display font-bold text-xs sm:text-sm text-[#18181B] mt-0.5 line-clamp-1">
                  {item.name}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Peta Kampus */}
      <section className="bg-[#F7F5F0] border-t border-zinc-200 py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#1D4ED8]" />
              <h2 className="font-display font-extrabold text-2xl uppercase">Peta &amp; Zona Kampus</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              {CAMPUS_INFO.address} — Berada di kawasan strategis Kota Padang, dekat pusat
              perkantoran, perbankan, dan halte utama Trans Padang.
            </p>

            <div className="space-y-2.5">
              {CAMPUS_MAP_ZONES.map((z) => (
                <div
                  key={z.code}
                  className="p-3.5 rounded-xl bg-white border border-zinc-200 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-[#18181B] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {z.code}
                    </span>
                    <span className="text-xs font-semibold text-[#18181B]">{z.name}</span>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-500 shrink-0">{z.floor}</span>
                </div>
              ))}
            </div>

            <a
              href="https://maps.google.com/?q=STIE+Perbankan+Indonesia+Padang"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] text-white px-5 py-2.5 text-xs font-bold hover:bg-blue-700"
            >
              Buka Lokasi di Google Maps <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-xs">
            <iframe
              title="Peta Lokasi STIE Perbankan Indonesia Padang"
              src="https://www.openstreetmap.org/export/embed.html?bbox=100.3420%2C-0.9160%2C100.3680%2C-0.8960&layer=mapnik"
              className="w-full h-[380px] sm:h-[440px] border-0"
              loading="lazy"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
