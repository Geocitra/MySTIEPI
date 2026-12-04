import { ArrowRight, BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { lecturerApi } from '../../lib/lecturerApi';
import type { KelasKuliahItem } from '../../lib/studentApi';

export function LecturerClassesPage() {
  const { user } = useAuth();
  const [kelasList, setKelasList] = useState<KelasKuliahItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void lecturerApi
      .listKelas()
      .then((res) => {
        const nidn = user?.dosenProfile?.nidn;
        const filtered =
          user?.primary_role === 'dosen' && nidn
            ? res.data.filter((k) => k.dosen.nidn === nidn)
            : res.data;
        setKelasList(filtered);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat kelas diampu'))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
          Kelas Perkuliahan Diampu
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Kelola sesi kuliah, bahan ajar RBV, tugas, approval dispensasi, dan finalisasi nilai
          akhir mahasiswa.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs text-zinc-500">Memuat daftar kelas...</div>
      ) : kelasList.length === 0 ? (
        <div className="p-6 rounded-2xl bg-[#F7F5F0] border border-zinc-200 text-sm text-zinc-600">
          Belum ada kelas kuliah yang ditugaskan kepada Anda pada periode ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {kelasList.map((k) => (
            <div
              key={k.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F5F0]">
                    Kelas {k.namaKelas}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {k._count?.enrollments ?? 0}/{k.kuota} Mhs
                  </span>
                </div>
                <h2 className="font-display font-bold text-base text-[#18181B]">
                  {k.mataKuliah.namaMk}
                </h2>
                <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>
                    {k.mataKuliah.kodeMk} • {k.mataKuliah.sks} SKS • {k.tahunAkademik.nama}
                  </span>
                </p>
              </div>

              <Link
                to={`/dashboard/dosen/kelas/${k.id}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800"
              >
                <span>Kelola Kelas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
