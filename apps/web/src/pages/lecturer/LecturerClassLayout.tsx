import { CreateAnnouncementSchema } from '@mystiepi/shared';
import { ArrowLeft, Bell } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Outlet, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { PortalModal } from '../../components/ui/PortalModal';
import { LECTURER_CLASS_NAV_ITEMS } from '../../config/lecturerClassNav';
import { useOptionalAuth } from '../../context/AuthContext';
import { lecturerApi, type ClassEnrollmentItem } from '../../lib/lecturerApi';
import type { KelasKuliahItem, SesiKuliahItem } from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';

export interface LecturerClassOutletContext {
  kelasId: string;
  kelas: KelasKuliahItem | null;
  sesiList: SesiKuliahItem[];
  enrollments: ClassEnrollmentItem[];
  refreshBaseData: () => Promise<void>;
  setError: (msg: string | null) => void;
  setNotice: (msg: string | null) => void;
}

export function useLecturerClassContext() {
  return useOutletContext<LecturerClassOutletContext>();
}

export function LecturerClassLayout() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const { kelasId } = useParams<{ kelasId: string }>();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [allKelas, setAllKelas] = useState<KelasKuliahItem[]>([]);
  const [kelas, setKelas] = useState<KelasKuliahItem | null>(null);
  const [sesiList, setSesiList] = useState<SesiKuliahItem[]>([]);
  const [enrollments, setEnrollments] = useState<ClassEnrollmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [annOpen, setAnnOpen] = useState(false);
  const [annJudul, setAnnJudul] = useState('');
  const [annKonten, setAnnKonten] = useState('');
  const [annSaving, setAnnSaving] = useState(false);

  const refreshBaseData = useCallback(async () => {
    if (!kelasId) return;
    setLoading(true);
    setError(null);
    try {
      const [kRes, sRes, eRes] = await Promise.all([
        lecturerApi.listKelas(),
        lecturerApi.listSesiByKelas(kelasId),
        lecturerApi.listEnrollmentsByKelas(kelasId),
      ]);
      const nidn = user?.dosenProfile?.nidn;
      const filteredKelas =
        user?.primary_role === 'dosen' && nidn
          ? kRes.data.filter((item) => item.dosen.nidn === nidn)
          : kRes.data;
      setAllKelas(filteredKelas);
      setKelas(filteredKelas.find((item) => item.id === kelasId) ?? null);
      setSesiList(sRes.data);
      setEnrollments(eRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data kelas');
    } finally {
      setLoading(false);
    }
  }, [kelasId, user]);

  useEffect(() => {
    void refreshBaseData();
  }, [refreshBaseData]);

  useEffect(() => {
    setError(null);
    setNotice(null);
  }, [pathname]);

  if (!kelasId) return null;

  const handlePublishAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateAnnouncementSchema, {
      judul: annJudul,
      konten: annKonten,
      target_role: 'mahasiswa',
      kelas_id: kelasId,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    setAnnSaving(true);
    try {
      await lecturerApi.createAnnouncement(parsed.data);
      setNotice('Pengumuman kelas berhasil dipublikasikan ke mahasiswa.');
      setAnnJudul('');
      setAnnKonten('');
      setAnnOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mempublikasikan pengumuman');
    } finally {
      setAnnSaving(false);
    }
  };

  const activeSlug = pathname.split('/').pop() ?? 'materi';
  const activeNav =
    LECTURER_CLASS_NAV_ITEMS.find((item) => item.slug === activeSlug) ??
    LECTURER_CLASS_NAV_ITEMS[0];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-5 py-4 sm:py-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3.5 border-b border-zinc-200">
        <div>
          <Link
            to="/elearning"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-zinc-500 hover:text-[#18181B] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar Kelas
          </Link>
          <h1 className="font-display font-extrabold text-xl sm:text-2xl uppercase">
            {kelas ? `${kelas.namaKelas} — ${kelas.mataKuliah.namaMk}` : 'Pengelolaan Kelas'}
          </h1>
          <p className="text-xs text-zinc-600 mt-0.5">
            <strong className="text-[#18181B]">{activeNav.label}:</strong> {activeNav.helper}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setAnnOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-amber-300" /> + Pengumuman Kelas
          </button>
          {allKelas.length > 1 && (
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Ganti Kelas Lain
              </label>
              <select
                value={kelasId}
                onChange={(e) => navigate(`/elearning/dosen/kelas/${e.target.value}/${activeNav.slug}`)}
                className="px-3.5 py-2 rounded-xl bg-white border border-zinc-300 text-xs font-semibold"
              >
                {allKelas.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.namaKelas} — {item.mataKuliah.namaMk}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <PortalModal
        open={annOpen}
        onClose={() => setAnnOpen(false)}
        title="Buat Pengumuman Kelas"
        subtitle="Informasi Kelas"
      >
        <form onSubmit={handlePublishAnnouncement} className="space-y-3">
          <input
            type="text"
            required
            value={annJudul}
            onChange={(e) => setAnnJudul(e.target.value)}
            placeholder="Judul pengumuman (cth. Info Kuliah Pengganti)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <textarea
            required
            rows={4}
            value={annKonten}
            onChange={(e) => setAnnKonten(e.target.value)}
            placeholder="Isi pengumuman untuk mahasiswa kelas ini (min. 10 karakter)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAnnOpen(false)}
              className="px-4 py-2 rounded-full border border-zinc-300 text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={annSaving}
              className="px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
            >
              {annSaving ? 'Mengirim...' : 'Publikasikan'}
            </button>
          </div>
        </form>
      </PortalModal>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs text-zinc-500">
          Memuat data kelas pengajaran...
        </div>
      ) : (
        <Outlet
          context={
            {
              kelasId,
              kelas,
              sesiList,
              enrollments,
              refreshBaseData,
              setError,
              setNotice,
            } satisfies LecturerClassOutletContext
          }
        />
      )}
    </section>
  );
}
