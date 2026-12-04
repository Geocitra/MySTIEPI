import { Compass, ExternalLink, MapPin, MoveHorizontal, Pause, Play } from 'lucide-react';
import { useEffect, useState, type PointerEvent } from 'react';
import { CAMPUS_INFO } from '../../data/campusData';

const TOUR_SPOTS = [
  {
    id: 'gedung',
    name: 'Gedung Utama Kampus Ulak Karang',
    tag: 'EXTERIOR // 360° PANORAMA',
    image: '/images/real/stiepi-gedung.jpg',
    desc: 'Fasad utama kampus STIEPI Padang yang strategis di koridor pendidikan Ulak Karang, mudah diakses kendaraan umum maupun Trans Padang.',
  },
  {
    id: 'minibank',
    name: 'Mini Bank & Laboratorium Perbankan',
    tag: 'LAB PRAKTIK // PERBANKAN',
    image: '/images/campus/training-offline-lab.jpg',
    desc: 'Ruang simulasi operasional teller, customer service, analisis kredit, dan sistem informasi akuntansi perbankan.',
  },
  {
    id: 'perpustakaan',
    name: 'Perpustakaan & Ruang Baca Digital',
    tag: 'DIGITAL LIBRARY // RISET',
    image: '/images/campus/activity-perpustakaan.jpg',
    desc: 'Koleksi literatur manajemen, akuntansi, perbankan syariah/konvensional, serta akses Ruang Baca Virtual.',
  },
  {
    id: 'kuliah',
    name: 'Ruang Kuliah Hybrid & Seminar',
    tag: 'SMART CLASSROOM',
    image: '/images/real/kampus-1.jpg',
    desc: 'Ruang perkuliahan interaktif yang mendukung pembelajaran tatap muka sekaligus Tutorial Webinar (Tuweb).',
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
  const [spotIdx, setSpotIdx] = useState(0);
  const [panX, setPanX] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [lastClientX, setLastClientX] = useState(0);
  const [autoPan, setAutoPan] = useState(true);

  const spot = TOUR_SPOTS[spotIdx];

  useEffect(() => {
    if (!autoPan || dragging) return;
    const timer = window.setInterval(() => {
      setPanX((prev) => (prev >= 95 ? 5 : prev + 0.35));
    }, 40);
    return () => window.clearInterval(timer);
  }, [autoPan, dragging]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    setLastClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const delta = e.clientX - lastClientX;
    setLastClientX(e.clientX);
    setPanX((prev) => Math.max(0, Math.min(100, prev - delta * 0.2)));
  };

  return (
    <div className="bg-white text-[#18181B]">
      <section className="bg-[#18181B] text-white py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-6 space-y-3">
          <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 text-blue-300">
            TUR KAMPUS // VIRTUAL TOUR 360° &amp; PETA LOKASI
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight">
            Jelajahi Kampus STIEPI Padang
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 max-w-2xl">
            Geser tampilan panorama untuk melihat suasana gedung dan fasilitas laboratorium, lalu
            cek denah zona kampus serta lokasi strategis di Ulak Karang, Padang.
          </p>
        </div>
      </section>

      {/* Virtual Tour 360 Panoramic Viewer */}
      <section className="max-w-7xl mx-auto px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-2xl uppercase">
              Virtual Tour Panorama
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setAutoPan((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-zinc-300 text-xs font-bold hover:bg-zinc-100 cursor-pointer"
          >
            {autoPan ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autoPan ? 'Jeda Putar Otomatis' : 'Putar Panorama Otomatis'}
          </button>
        </div>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => setDragging(false)}
          className="relative h-[380px] sm:h-[480px] rounded-3xl overflow-hidden border border-zinc-200 bg-zinc-900 select-none cursor-grab active:cursor-grabbing shadow-lg"
        >
          <div
            className="w-full h-full bg-cover transition-[background-position] duration-75"
            style={{
              backgroundImage: `url(${spot.image})`,
              backgroundSize: '150% auto',
              backgroundPosition: `${panX}% center`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30 pointer-events-none" />

          <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
            <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur text-white font-mono text-[10px] font-bold uppercase">
              {spot.tag}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur text-white font-mono text-[10px]">
              <MoveHorizontal className="w-3.5 h-3.5" /> Geser Kiri / Kanan
            </span>
          </div>

          <div className="absolute bottom-6 left-6 right-6 text-white pointer-events-none">
            <h3 className="font-display font-extrabold text-2xl sm:text-3xl">{spot.name}</h3>
            <p className="text-xs sm:text-sm text-zinc-200 mt-1 max-w-2xl">{spot.desc}</p>
          </div>
        </div>

        {/* Room Switcher */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TOUR_SPOTS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSpotIdx(idx);
                setPanX(50);
              }}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                idx === spotIdx
                  ? 'border-[#1D4ED8] bg-blue-50/70 shadow-xs'
                  : 'border-zinc-200 bg-[#F7F5F0] hover:bg-zinc-100'
              }`}
            >
              <div className="font-mono text-[10px] font-bold text-[#1D4ED8] uppercase">
                Titik 0{idx + 1}
              </div>
              <div className="font-display font-bold text-xs sm:text-sm text-[#18181B] mt-0.5 line-clamp-1">
                {item.name}
              </div>
            </button>
          ))}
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
