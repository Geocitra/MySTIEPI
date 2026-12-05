import { EnrollKrsSchema } from '@mystiepi/shared';
import { ArrowRight, BookOpen, CheckCircle2, PlusCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  studentApi,
  type KelasKuliahItem,
  type KrsEnrollmentItem,
} from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

export function StudentKrsPage() {
  const [kelasList, setKelasList] = useState<KelasKuliahItem[]>([]);
  const [myKrs, setMyKrs] = useState<KrsEnrollmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [kRes, mRes] = await Promise.all([studentApi.listKelas(), studentApi.getMyKrs()]);
      setKelasList(kRes.data);
      setMyKrs(mRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data KRS & kelas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const enrolledMap = new Map(myKrs.map((e) => [e.kelas.id, e]));

  const handleEnroll = async (kelasId: string) => {
    const parsed = validateWithSchema(EnrollKrsSchema, { kelas_id: kelasId });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setEnrollingId(kelasId);
    setError(null);
    setFeedback(null);
    try {
      await studentApi.enrollKrs(parsed.data);
      setFeedback('Berhasil mengambil kelas ke KRS Anda.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendaftar kelas KRS');
    } finally {
      setEnrollingId(null);
    }
  };

  const handleActivateTuton = async (enrollmentId: string) => {
    setActivatingId(enrollmentId);
    setError(null);
    setFeedback(null);
    try {
      await studentApi.activateTuton(enrollmentId);
      setFeedback('Tutorial Online (Tuton) berhasil diaktivasi untuk mata kuliah ini.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktivasi Tuton');
    } finally {
      setActivatingId(null);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            KRS &amp; Kelas Perkuliahan Saya
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Kelola Kartu Rencana Studi (KRS) dan masuk ke ruang kelas LMS untuk materi, presensi,
            tugas, diskusi, serta ujian.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {feedback}
        </div>
      )}

      {/* Kelas Terdaftar */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#DC171F]" />
          <h2 className="font-display font-extrabold text-lg uppercase">Kelas Aktif di KRS Saya</h2>
        </div>

        {loading ? (
          <div className="p-6 rounded-2xl bg-[#F7F5F0] text-xs text-zinc-500">
            Memuat KRS...
          </div>
        ) : myKrs.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#F7F5F0] border border-zinc-200 text-sm text-zinc-600">
            Belum ada kelas yang diambil di KRS. Pilih kelas dari katalog di bawah.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myKrs.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F5F0] text-[#18181B]">
                      {item.kelas.mataKuliah.kodeMk} • Kelas {item.kelas.namaKelas}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        item.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : item.status === 'dropped'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#18181B]">
                    {item.kelas.mataKuliah.namaMk}
                  </h3>
                  <p className="text-xs text-zinc-600">
                    {item.kelas.mataKuliah.kodeMk} • {item.kelas.mataKuliah.sks} SKS • Dosen:{' '}
                    {item.kelas.dosen.user.namaLengkap}
                  </p>
                </div>

                {item.status === 'approved' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {item.tutonActivatedAt ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold uppercase border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Tuton Aktif
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={activatingId === item.id}
                        onClick={() => void handleActivateTuton(item.id)}
                        className="px-3.5 py-2 rounded-full bg-amber-100 text-amber-900 font-mono text-[10px] font-bold uppercase hover:bg-amber-200 disabled:opacity-50 cursor-pointer"
                      >
                        {activatingId === item.id ? 'Aktivasi...' : 'Aktivasi Tuton'}
                      </button>
                    )}
                    <Link
                      to={`/dashboard/kelas/${item.kelas.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800"
                    >
                      <span>Masuk Kelas LMS</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <span className="text-xs font-mono text-zinc-500">
                    Menunggu persetujuan KRS / tidak aktif
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Katalog Kelas Tersedia */}
      <div className="space-y-4">
        <h2 className="font-display font-extrabold text-lg uppercase">Katalog Kelas Dibuka</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {kelasList.map((k) => {
            const existing = enrolledMap.get(k.id);
            return (
              <div
                key={k.id}
                className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-[#DC171F]">
                      {k.mataKuliah.kodeMk} • Kelas {k.namaKelas} • {k.tahunAkademik.nama}
                    </span>
                    {k.mataKuliah.prodi && (
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-zinc-200 text-zinc-700">
                        {k.mataKuliah.prodi.namaProdi}
                      </span>
                    )}
                  </div>
                  <div className="font-display font-bold text-base text-[#18181B]">
                    {k.mataKuliah.namaMk} ({k.mataKuliah.sks} SKS)
                  </div>
                  <div className="text-xs text-zinc-600">
                    Dosen: {k.dosen.user.namaLengkap} • Terisi {k._count?.enrollments ?? 0}/
                    {k.kuota}
                  </div>
                </div>

                {existing ? (
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> {existing.status}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={enrollingId === k.id}
                    onClick={() => void handleEnroll(k.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{enrollingId === k.id ? 'Proses...' : 'Ambil KRS'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
