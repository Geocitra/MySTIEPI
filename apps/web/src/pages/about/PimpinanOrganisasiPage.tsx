import { Building2, ShieldCheck, Users } from 'lucide-react';
import { CAMPUS_UNITS } from '../../data/campusData';

const EXECUTIVES = [
  {
    role: 'Ketua STIEPI Padang',
    name: 'Dr. H. Rahmad Hidayat, S.E., M.M.',
    unit: 'Pimpinan Tertinggi Institusi',
    focus: 'Kebijakan strategis perguruan tinggi, tata kelola yayasan, dan kemitraan perbankan.',
  },
  {
    role: 'Wakil Ketua I (Bidang Akademik)',
    name: 'Dr. Hendra Saputra, S.E., M.M.',
    unit: 'Akademik & Inovasi Pembelajaran',
    focus: 'Kurikulum KKNI, akreditasi LAMEMBA, LMS MySTIEPI, dan kualitas dosen.',
  },
  {
    role: 'Wakil Ketua II (Bidang Keuangan & SDM)',
    name: 'Rina Marlina, S.E., M.Ak., Ak.',
    unit: 'Keuangan, Umum & Infrastruktur',
    focus: 'Tata kelola anggaran, pengembangan SDM, dan fasilitas laboratorium kampus.',
  },
  {
    role: 'Wakil Ketua III (Bidang Kemahasiswaan)',
    name: 'Fajar Ramadhan, S.E., M.B.A.',
    unit: 'Kemahasiswaan, Alumni & Kerjasama',
    focus: 'Pembinaan BEM/HIMA/UKM, karir alumni, beasiswa, dan kemitraan UMKM.',
  },
];

const PRODI_AND_SENATE = [
  {
    jabatan: 'Ketua Program Studi S1 Manajemen',
    pejabat: 'Dr. Hendra Saputra, S.E., M.M.',
    keterangan: 'Pengelolaan akademik, perwalian, dan peminatan Manajemen Perbankan & Pemasaran.',
  },
  {
    jabatan: 'Ketua Program Studi S1 Akuntansi',
    pejabat: 'Rina Marlina, S.E., M.Ak., Ak.',
    keterangan: 'Pengelolaan akademik, lab akuntansi perbankan, audit, dan perpajakan.',
  },
  {
    jabatan: 'Ketua Senat Akademik',
    pejabat: 'Prof. (Assoc.) Drs. Syahrul Anwar, M.Si.',
    keterangan: 'Badan normatif tertinggi bidang akademik, etika sivitas, dan pertimbangan kebijakan.',
  },
  {
    jabatan: 'Kepala Lembaga Sertifikasi Profesi (LSP)',
    pejabat: 'Dewi Sartika, S.E., M.M.',
    keterangan: 'Penyelenggaraan uji kompetensi BNSP dan pembinaan asesor kompetensi.',
  },
];

export function PimpinanOrganisasiPage() {
  return (
    <div className="bg-white text-[#18181B]">
      <section className="bg-[#18181B] text-white py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-6 space-y-3">
          <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 text-blue-300">
            STRUKTUR ORGANISASI // PIMPINAN &amp; SENAT
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight">
            Pimpinan &amp; Tata Kelola Institusi
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 max-w-2xl">
            Susunan pimpinan, senat akademik, pengelola program studi, serta unit pelaksana teknis
            di lingkungan STIE Perbankan Indonesia Padang.
          </p>
        </div>
      </section>

      {/* Pimpinan Utama */}
      <section className="max-w-7xl mx-auto px-6 py-16 space-y-8">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className="font-display font-extrabold text-2xl uppercase">Jajaran Pimpinan</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {EXECUTIVES.map((exec, idx) => (
            <div
              key={exec.role}
              className="rounded-2xl border border-zinc-200 bg-[#F7F5F0] p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#18181B] text-white flex items-center justify-center font-display font-extrabold text-lg">
                  0{idx + 1}
                </div>
                <div className="font-mono text-[11px] font-bold uppercase text-[#1D4ED8]">
                  {exec.role}
                </div>
                <h3 className="font-display font-extrabold text-lg text-[#18181B] leading-snug">
                  {exec.name}
                </h3>
                <p className="text-xs text-zinc-600 leading-relaxed">{exec.focus}</p>
              </div>
              <div className="pt-3 border-t border-zinc-200 font-mono text-[10px] uppercase text-zinc-500">
                {exec.unit}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Senat & Kaprodi */}
      <section className="bg-[#F7F5F0] border-y border-zinc-200 py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#1D4ED8]" />
            <h2 className="font-display font-extrabold text-2xl uppercase">
              Senat Akademik, Kaprodi &amp; LSP
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PRODI_AND_SENATE.map((item) => (
              <div
                key={item.jabatan}
                className="p-6 rounded-2xl bg-white border border-zinc-200 space-y-1.5"
              >
                <div className="font-mono text-[11px] font-bold uppercase text-[#1D4ED8]">
                  {item.jabatan}
                </div>
                <div className="font-display font-bold text-base text-[#18181B]">
                  {item.pejabat}
                </div>
                <p className="text-xs text-zinc-600">{item.keterangan}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Unit Pelaksana & Biro */}
      <section className="max-w-7xl mx-auto px-6 py-16 space-y-8">
        <div className="flex items-center gap-2.5">
          <Building2 className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className="font-display font-extrabold text-2xl uppercase">
            Unit Kerja &amp; Biro Layanan
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAMPUS_UNITS.map((u) => (
            <div
              key={u.code}
              className="p-5 rounded-2xl border border-zinc-200 bg-white space-y-1.5"
            >
              <span className="inline-block font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-100 text-[#18181B]">
                {u.code}
              </span>
              <h3 className="font-display font-bold text-sm text-[#18181B]">{u.name}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">{u.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
