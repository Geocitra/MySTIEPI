import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Bus, Coffee, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

const PADANG_LANDMARKS = [
  {
    name: 'Pantai Padang (Taplau)',
    tag: 'PESISIR & RUANG PUBLIK',
    desc: 'Pantai Padang, yang akrab disebut Taplau, menjadi ruang terbuka di tepi Samudra Hindia. Warga dan pengunjung datang untuk menikmati garis pantai, pemandangan matahari terbenam, dan kuliner di sepanjang kawasan pesisir.',
    image: '/images/padang/pantai-padang-gunung.jpg',
    imageAlt: 'Ombak di Pantai Padang dengan Gunung Padang di latar',
    credit: 'Undeka 11 / Wikimedia Commons',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Ombak_di_Pantai_Padang_dengan_latar_Gunung_Padang.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    name: 'Masjid Raya Sumatera Barat',
    tag: 'ARSITEKTUR MINANGKABAU',
    desc: 'Masjid Raya Sumatera Barat menjadi salah satu landmark kota dengan bentuk atap bergonjong yang merujuk pada arsitektur Rumah Gadang. Bangunan modern ini juga menjadi ruang ibadah dan kegiatan masyarakat.',
    image: '/images/padang-masjid-raya.jpg',
    imageAlt: 'Masjid Raya Sumatera Barat di Padang pada malam hari',
    credit: 'Zahirulnukman / Wikimedia Commons',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Pemandangan_malam_Masjid_Raya_Sumatera_Barat_20241022.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    name: 'Jembatan Siti Nurbaya & Batang Arau',
    tag: 'KOTA TUA & TEPIAN SUNGAI',
    desc: 'Jembatan Siti Nurbaya membentang di atas Batang Arau dan menghubungkan pusat kota dengan kawasan Gunung Padang. Di sekitarnya, kawasan Muaro memperlihatkan jejak sejarah dan aktivitas pesisir Padang.',
    image: '/images/padang/jembatan-siti-nurbaya.jpg',
    imageAlt: 'Jembatan Siti Nurbaya melintasi Batang Arau di Padang',
    credit: 'Afdhal Sy / Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Jembatan_Siti_Nurbaya.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    name: 'Museum Adityawarman',
    tag: 'SEJARAH & BUDAYA',
    desc: 'Museum Adityawarman menyimpan koleksi sejarah dan budaya Sumatera Barat. Arsitekturnya mengambil bentuk Rumah Gadang, sehingga menjadi salah satu penanda budaya di pusat Kota Padang.',
    image: '/images/padang/museum-adityawarman.jpg',
    imageAlt: 'Bangunan Museum Adityawarman dengan arsitektur Rumah Gadang',
    credit: 'Rieulraitday / Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Museum_Adityawarman.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    name: 'Pantai Air Manis',
    tag: 'PESISIR & CERITA RAKYAT',
    desc: 'Pantai Air Manis dikenal lewat legenda Malin Kundang yang hidup dalam cerita rakyat setempat. Dari kawasan pesisir ini, pengunjung dapat menikmati panorama laut dan gugusan pulau di sekitarnya.',
    image: '/images/padang/pantai-air-manis.jpg',
    imageAlt: 'Panorama pesisir Pantai Air Manis dan perbukitan di sekitarnya',
    credit: 'DahliaDahlia Putri / Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pantai_Air_Manis_Gunung_Padang.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
] as const;

const PADANG_HERO_PHOTO = {
  image: '/images/padang/pantai-padang-hero.jpg',
  imageAlt: 'Garis pantai Kota Padang di tepi Samudra Hindia',
  credit: 'Kementerian PUPR / Wikimedia Commons',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pantai_Padang_2018.jpg',
  license: 'Public domain',
};

const LIVING_HIGHLIGHTS = [
  {
    icon: Wallet,
    title: 'Biaya Hidup Mahasiswa Terjangkau',
    desc: 'Akomodasi kos di sekitar Ulak Karang & Khatib Sulaiman berkisar Rp 600rb–1,3jt/bulan dengan pilihan kuliner Minang yang melimpah dan ekonomis.',
  },
  {
    icon: Bus,
    title: 'Akses Trans Padang & Bandara BIM',
    desc: 'Lokasi kampus terhubung langsung dengan koridor Trans Padang dan hanya ± 30 menit menuju Bandara Internasional Minangkabau (BIM).',
  },
  {
    icon: Coffee,
    title: 'Ekosistem UMKM & Ruang Kreatif',
    desc: 'Kota Padang memiliki ratusan kafe studi, co-working space, serta UMKM aktif yang menjadi mitra praktik bisnis mahasiswa STIEPI.',
  },
];

function PhotoCredit({
  credit,
  sourceUrl,
  license,
  licenseUrl,
}: {
  credit: string;
  sourceUrl: string;
  license: string;
  licenseUrl?: string;
}) {
  return (
    <figcaption className="mt-2 text-[10px] text-zinc-500">
      Foto:{' '}
      <a href={sourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {credit}
      </a>{' '}
      ·{' '}
      {licenseUrl ? (
        <a
          href={licenseUrl}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          {license}
        </a>
      ) : (
        license
      )}
    </figcaption>
  );
}

export function KehidupanPadangPage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="bg-white text-[#18181B]">
      <section className="relative isolate min-h-[32rem] overflow-hidden bg-[#18181B] text-white sm:min-h-[38rem]">
        <img
          src={PADANG_HERO_PHOTO.image}
          alt={PADANG_HERO_PHOTO.imageAlt}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/15 to-black/20" />
        <div className="mx-auto flex min-h-[32rem] max-w-7xl items-end justify-center px-6 pb-12 text-center sm:min-h-[38rem] sm:px-10 sm:pb-16">
          <div className="max-w-4xl">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-blue-200">
              PADANG // SUMATERA BARAT
            </span>
            <h1 className="mt-3 font-display text-4xl font-extrabold uppercase tracking-tight sm:text-6xl">
              Kehidupan di Padang
            </h1>
            <div className="mx-auto mt-4 h-1 w-20 bg-[#1D4ED8]" />
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
              Padang memadukan kota pesisir, budaya Minangkabau, dan aktivitas masyarakat yang
              tumbuh di Sumatera Barat.
            </p>
            <Link
              to="/tentang/tur-kampus"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white underline underline-offset-4"
            >
              Lihat Peta Kampus <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        <div className="absolute bottom-2 right-4 sm:right-8">
          <PhotoCredit {...PADANG_HERO_PHOTO} />
        </div>
      </section>

      <div>
        {PADANG_LANDMARKS.map((landmark, index) => {
          const imageLeft = index % 2 === 0;
          return (
            <section
              key={landmark.name}
              className={`relative overflow-hidden py-12 sm:py-20 ${
                imageLeft ? 'bg-white' : 'bg-[#F7F5F0]'
              }`}
            >
              <motion.div
                initial={{
                  opacity: prefersReducedMotion ? 1 : 0,
                  x: prefersReducedMotion ? 0 : imageLeft ? -80 : 80,
                }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: 'easeOut' }}
                className="mx-auto max-w-7xl px-6 sm:px-10"
              >
                <div className="grid items-center lg:grid-cols-12">
                  <figure
                    className={`relative z-0 lg:col-span-8 lg:row-start-1 ${
                      imageLeft ? 'lg:col-start-1' : 'lg:col-start-5'
                    }`}
                  >
                    <div className="bg-white p-2 shadow-xl sm:p-3">
                      <img
                        src={landmark.image}
                        alt={landmark.imageAlt}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </div>
                    <PhotoCredit
                      credit={landmark.credit}
                      sourceUrl={landmark.sourceUrl}
                      license={landmark.license}
                      licenseUrl={landmark.licenseUrl}
                    />
                  </figure>
                  <article
                    className={`relative z-10 mx-4 -mt-8 bg-white p-6 shadow-xl sm:p-8 lg:mx-0 lg:mt-0 lg:col-span-6 lg:row-start-1 ${
                      imageLeft ? 'lg:col-start-7' : 'lg:col-start-1'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                      {landmark.tag}
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-extrabold uppercase sm:text-3xl">
                      {landmark.name}
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-zinc-600">
                      {landmark.desc}
                    </p>
                  </article>
                </div>
              </motion.div>
            </section>
          );
        })}
      </div>

      {/* Biaya Hidup, Transportasi & Fasilitas Kota */}
      <section className="border-t border-zinc-200 bg-[#F7F5F0] py-16">
        <div className="mx-auto max-w-7xl space-y-8 px-6 sm:px-10">
          <h2 className="font-display text-2xl font-extrabold uppercase sm:text-3xl">
            Kenyamanan Tinggal &amp; Mobilitas Mahasiswa
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {LIVING_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="space-y-3 border-t-2 border-[#1D4ED8] bg-white p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center bg-blue-50 text-[#1D4ED8]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#18181B]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-zinc-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
