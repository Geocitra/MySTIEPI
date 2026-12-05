import {
  CMS_POST_TYPES,
  ConvertPmbToMahasiswaSchema,
  CreateCmsPostSchema,
  CreateDosenSchema,
  CreateKelasKuliahSchema,
  CreateMahasiswaSchema,
  CreateMataKuliahSchema,
  CreateProdiSchema,
  CreatePublicDocumentSchema,
  CreateTahunAkademikSchema,
  PUBLIC_DOC_CATEGORIES,
  RespondTicketSchema,
  ReviewDataChangeRequestSchema,
  ReviewPmbApplicantSchema,
  SiadakImportKrsSchema,
  USER_ROLES,
  type CmsPostType,
  type PublicDocCategory,
} from '@mystiepi/shared';
import {
  BookOpen,
  ClipboardCheck,
  FileUp,
  GraduationCap,
  MessageSquare,
  Newspaper,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminControlBapTab } from '../../components/admin/AdminControlBapTab';
import { AdminKelasManageSection } from '../../components/admin/AdminKelasManageSection';
import {
  adminApi,
  type AdminDataChangeItem,
  type AdminTicketItem,
  type AdminUserItem,
  type MataKuliahItem,
  type PmbApplicantAdminItem,
  type TahunAkademikItem,
} from '../../lib/adminApi';
import { downloadAuthenticatedFile, type ProdiItem } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';

type TabKey = 'akademik' | 'users' | 'pmb' | 'layanan' | 'cms' | 'kontrol';

export function AdminAkademikPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') as TabKey | null;
  const [tab, setTab] = useState<TabKey>(
    initialTab && ['akademik', 'users', 'pmb', 'layanan', 'cms', 'kontrol'].includes(initialTab)
      ? initialTab
      : 'akademik'
  );
  const [prodis, setProdis] = useState<ProdiItem[]>([]);
  const [tahuns, setTahuns] = useState<TahunAkademikItem[]>([]);
  const [mks, setMks] = useState<MataKuliahItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [applicants, setApplicants] = useState<PmbApplicantAdminItem[]>([]);
  const [tickets, setTickets] = useState<AdminTicketItem[]>([]);
  const [dataChanges, setDataChanges] = useState<AdminDataChangeItem[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Master Akademik forms
  const [kodeProdi, setKodeProdi] = useState('');
  const [namaProdi, setNamaProdi] = useState('');
  const [jenjangProdi, setJenjangProdi] = useState<'D3' | 'S1' | 'S2'>('S1');

  const [kodeTa, setKodeTa] = useState('');
  const [namaTa, setNamaTa] = useState('');
  const [krsStart, setKrsStart] = useState('');
  const [krsEnd, setKrsEnd] = useState('');

  const [mkProdiId, setMkProdiId] = useState('');
  const [kodeMk, setKodeMk] = useState('');
  const [namaMk, setNamaMk] = useState('');
  const [sksMk, setSksMk] = useState(3);

  const [kelasMkId, setKelasMkId] = useState('');
  const [kelasTaId, setKelasTaId] = useState('');
  const [kelasDosenId, setKelasDosenId] = useState('');
  const [namaKelas, setNamaKelas] = useState('A');
  const [siadakText, setSiadakText] = useState('');

  // Create user form
  const [userType, setUserType] = useState<'mahasiswa' | 'dosen'>('mahasiswa');
  const [uNama, setUNama] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPass, setUPass] = useState('');
  const [uCode, setUCode] = useState('');
  const [uProdiId, setUProdiId] = useState('');
  const [uDosenPaId, setUDosenPaId] = useState('');

  // PMB Convert inputs
  const [convertNim, setConvertNim] = useState<Record<string, string>>({});
  const [convertPass, setConvertPass] = useState<Record<string, string>>({});

  // Ticket response
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});

  // CMS & Public Doc forms
  const [docKat, setDocKat] = useState<PublicDocCategory>('AKREDITASI');
  const [docJudul, setDocJudul] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [postTipe, setPostTipe] = useState<CmsPostType>('BERITA');
  const [postJudul, setPostJudul] = useState('');
  const [postSlug, setPostSlug] = useState('');
  const [postKonten, setPostKonten] = useState('');

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [pRes, taRes, mkRes, uRes, aRes, tRes, dcRes] = await Promise.all([
        adminApi.listProdi(),
        adminApi.listTahunAkademik(),
        adminApi.listMataKuliah(),
        adminApi.listUsers(),
        adminApi.listPmbApplicants(),
        adminApi.listTickets(),
        adminApi.listStudentRequests(),
      ]);
      setProdis(pRes.data);
      setTahuns(taRes.data);
      setMks(mkRes.data);
      setUsers(uRes.data.items);
      setApplicants(aRes.data);
      setTickets(tRes.data);
      setDataChanges(dcRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data admin akademik');
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const dosenProfiles = users
    .filter((u) => u.dosenProfile)
    .map((u) => ({ id: u.dosenProfile!.id, nama: u.namaLengkap, nidn: u.dosenProfile!.nidn }));

  const handleCreateProdi = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateProdiSchema, {
      kode_prodi: kodeProdi,
      nama_prodi: namaProdi,
      jenjang: jenjangProdi,
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.createProdi(parsed.data);
      setNotice('Program studi berhasil ditambahkan.');
      setKodeProdi('');
      setNamaProdi('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat prodi');
    }
  };

  const handleCreateTa = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateTahunAkademikSchema, {
      kode: kodeTa,
      nama: namaTa,
      is_active: true,
      krs_start_at: krsStart,
      krs_end_at: krsEnd,
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.createTahunAkademik(parsed.data);
      setNotice('Tahun akademik berhasil ditambahkan.');
      setKodeTa('');
      setNamaTa('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat tahun akademik');
    }
  };

  const handleCreateMk = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateMataKuliahSchema, {
      prodi_id: mkProdiId,
      kode_mk: kodeMk,
      nama_mk: namaMk,
      sks: sksMk,
      semester_paket: 1,
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.createMataKuliah(parsed.data);
      setNotice('Mata kuliah berhasil ditambahkan.');
      setKodeMk('');
      setNamaMk('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat mata kuliah');
    }
  };

  const handleCreateKelas = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateKelasKuliahSchema, {
      mata_kuliah_id: kelasMkId,
      tahun_akademik_id: kelasTaId,
      dosen_id: kelasDosenId,
      nama_kelas: namaKelas,
      kuota: 40,
      bobot_presensi: 15,
      bobot_tugas: 25,
      bobot_uts: 30,
      bobot_uas: 30,
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.createKelas(parsed.data);
      setNotice('Kelas kuliah berhasil dibuka.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuka kelas kuliah');
    }
  };

  const handleSiadakImport = async (e: FormEvent) => {
    e.preventDefault();
    const rows = siadakText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [nim = '', kode_mk = '', kode_tahun_akademik = '', nama_kelas = ''] = line
          .split(',')
          .map((s) => s.trim());
        return { nim, kode_mk, kode_tahun_akademik, nama_kelas };
      });

    const parsed = validateWithSchema(SiadakImportKrsSchema, { rows });
    if ('message' in parsed) return setError(parsed.message);

    setError(null);
    setNotice(null);
    try {
      const res = await adminApi.siadakImportKrs(parsed.data);
      setNotice(
        `Import KRS SIADAK selesai (${res.data.importedCount ?? rows.length} baris diproses).`
      );
      setSiadakText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal import KRS SIADAK');
    }
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (userType === 'mahasiswa') {
      const parsed = validateWithSchema(CreateMahasiswaSchema, {
        nama_lengkap: uNama,
        email: uEmail,
        password: uPass,
        nim: uCode,
        prodi_id: uProdiId,
        angkatan: new Date().getFullYear(),
        ...(uDosenPaId ? { dosen_pa_id: uDosenPaId } : {}),
      });
      if ('message' in parsed) return setError(parsed.message);
      try {
        await adminApi.createMahasiswa(parsed.data);
        setNotice('Akun Mahasiswa berhasil dibuat.');
        setUNama('');
        setUEmail('');
        setUPass('');
        setUCode('');
        await loadAll();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal membuat akun mahasiswa');
      }
    } else {
      const parsed = validateWithSchema(CreateDosenSchema, {
        nama_lengkap: uNama,
        email: uEmail,
        password: uPass,
        nidn: uCode,
        prodi_id: uProdiId,
        primary_role: 'dosen',
      });
      if ('message' in parsed) return setError(parsed.message);
      try {
        await adminApi.createDosen(parsed.data);
        setNotice('Akun Dosen berhasil dibuat.');
        setUNama('');
        setUEmail('');
        setUPass('');
        setUCode('');
        await loadAll();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal membuat akun dosen');
      }
    }
  };

  const handleToggleUser = async (u: AdminUserItem) => {
    setError(null);
    try {
      await adminApi.updateUserStatus(u.id, { is_active: !u.isActive });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status user');
    }
  };

  const handleActivateTa = async (taId: string) => {
    setError(null);
    setNotice(null);
    try {
      await adminApi.activateTahunAkademik(taId);
      setNotice('Tahun Akademik aktif berhasil diperbarui.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktifkan tahun akademik');
    }
  };

  const handleAssignDosenPa = async (userId: string, dosenPaId: string) => {
    setError(null);
    setNotice(null);
    try {
      await adminApi.assignDosenPa(userId, { dosen_pa_id: dosenPaId || null });
      setNotice('Dosen PA mahasiswa berhasil diperbarui.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menugaskan Dosen PA');
    }
  };

  const [convertProdi, setConvertProdi] = useState<Record<string, string>>({});
  const [pmbNote, setPmbNote] = useState<Record<string, string>>({});

  const handleReviewPmb = async (
    id: string,
    status: 'verified' | 'revision_needed' | 'selection_test' | 'passed' | 'rejected'
  ) => {
    const parsed = validateWithSchema(ReviewPmbApplicantSchema, {
      status,
      ...(pmbNote[id]?.trim() ? { catatan_seleksi: pmbNote[id].trim() } : {}),
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.reviewPmbApplicant(id, parsed.data);
      setNotice(`Status pendaftar PMB diubah menjadi ${status}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mereview PMB');
    }
  };

  const handleConvertPmb = async (id: string) => {
    const parsed = validateWithSchema(ConvertPmbToMahasiswaSchema, {
      nim: convertNim[id] ?? '',
      angkatan: new Date().getFullYear(),
      password: convertPass[id] ?? 'Stiepi2026!',
      ...(convertProdi[id] ? { prodi_diterima_id: convertProdi[id] } : {}),
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.convertPmbToMahasiswa(id, parsed.data);
      setNotice('Pendaftar berhasil dikonversi menjadi Mahasiswa aktif dengan NIM.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal konversi PMB ke Mahasiswa');
    }
  };

  const handleRespondTicket = async (id: string) => {
    const parsed = validateWithSchema(RespondTicketSchema, {
      status: 'responded',
      response_text: ticketReply[id] ?? '',
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.respondTicket(id, parsed.data);
      setNotice('Balasan tiket PPID terkirim.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membalas tiket');
    }
  };

  const handleReviewDataChange = async (id: string, status: 'approved' | 'rejected') => {
    const parsed = validateWithSchema(ReviewDataChangeRequestSchema, { status });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.reviewStudentRequest(id, parsed.data);
      setNotice(`Pengajuan perubahan data berhasil di-${status}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses perubahan data');
    }
  };

  const handleUploadPublicDoc = async (file: File | undefined) => {
    if (!file) return;
    setUploadingDoc(true);
    setError(null);
    try {
      const res = await adminApi.uploadPublicDoc(file);
      setDocUrl(res.data.file_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah PDF publik');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handlePublishDoc = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreatePublicDocumentSchema, {
      kategori: docKat,
      judul: docJudul,
      file_url: docUrl,
      is_published: true,
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.createPublicDocument(parsed.data);
      setNotice('Dokumen publik berhasil diterbitkan ke Pusat Unduh.');
      setDocJudul('');
      setDocUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menerbitkan dokumen');
    }
  };

  const handlePublishPost = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateCmsPostSchema, {
      tipe: postTipe,
      judul: postJudul,
      slug: postSlug,
      konten: postKonten,
      is_published: true,
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.createCmsPost(parsed.data);
      setNotice('Post berita/agenda berhasil diterbitkan.');
      setPostJudul('');
      setPostSlug('');
      setPostKonten('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menerbitkan berita/agenda');
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
          Admin Akademik &amp; Operasional Kampus
        </h1>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3">
        {(
          [
            { key: 'akademik', label: 'Master Akademik', icon: BookOpen },
            { key: 'users', label: 'Users & Role', icon: Users },
            { key: 'pmb', label: 'PMB & Konversi NIM', icon: GraduationCap },
            { key: 'layanan', label: 'PPID & Ubah Data', icon: MessageSquare },
            { key: 'cms', label: 'Pusat Unduh & CMS', icon: Newspaper },
            { key: 'kontrol', label: 'Kontrol, Pengumuman & BAP', icon: ClipboardCheck },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
                tab === t.key ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {tab === 'akademik' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreateProdi}
            className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base uppercase">Tambah Program Studi</h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Kode (cth. MNJ)"
                value={kodeProdi}
                onChange={(e) => setKodeProdi(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
              <select
                value={jenjangProdi}
                onChange={(e) => setJenjangProdi(e.target.value as 'D3' | 'S1' | 'S2')}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="S1">S1</option>
                <option value="D3">D3</option>
                <option value="S2">S2</option>
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Nama Program Studi"
              value={namaProdi}
              onChange={(e) => setNamaProdi(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Simpan Prodi
            </button>
          </form>

          <form
            onSubmit={handleCreateTa}
            className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base uppercase">Tambah Tahun Akademik</h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Kode 5 digit (20261)"
                value={kodeTa}
                onChange={(e) => setKodeTa(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Nama (Ganjil 2026/2027)"
                value={namaTa}
                onChange={(e) => setNamaTa(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="datetime-local"
                required
                value={krsStart}
                onChange={(e) => setKrsStart(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
              <input
                type="datetime-local"
                required
                value={krsEnd}
                onChange={(e) => setKrsEnd(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Simpan Tahun Akademik
            </button>
            {tahuns.length > 0 && (
              <div className="pt-3 border-t border-zinc-200 space-y-1.5">
                {tahuns.map((ta) => (
                  <div key={ta.id} className="flex items-center justify-between text-xs">
                    <span>
                      <strong>{ta.kode}</strong> — {ta.nama}
                    </span>
                    {ta.isActive ? (
                      <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Aktif
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleActivateTa(ta.id)}
                        className="font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-[#F7F5F0] hover:bg-zinc-200 cursor-pointer"
                      >
                        Aktifkan
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </form>

          <form
            onSubmit={handleCreateMk}
            className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base uppercase">Tambah Mata Kuliah</h2>
            <select
              required
              value={mkProdiId}
              onChange={(e) => setMkProdiId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="">-- Pilih Prodi --</option>
              {prodis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.jenjang} {p.namaProdi}
                </option>
              ))}
            </select>
            {userType === 'mahasiswa' && (
              <select
                value={uDosenPaId}
                onChange={(e) => setUDosenPaId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="">-- Dosen PA (Opsional) --</option>
                {users
                  .filter((u) => u.dosenProfile)
                  .map((d) => (
                    <option key={d.dosenProfile!.id} value={d.dosenProfile!.id}>
                      {d.namaLengkap} (NIDN {d.dosenProfile!.nidn})
                    </option>
                  ))}
              </select>
            )}
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Kode MK"
                value={kodeMk}
                onChange={(e) => setKodeMk(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Nama Mata Kuliah"
                value={namaMk}
                onChange={(e) => setNamaMk(e.target.value)}
                className="col-span-2 px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </div>
            <input
              type="number"
              min={1}
              max={6}
              value={sksMk}
              onChange={(e) => setSksMk(Number(e.target.value))}
              className="w-24 px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <button
              type="submit"
              className="ml-2 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Simpan MK
            </button>
          </form>

          <form
            onSubmit={handleCreateKelas}
            className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base uppercase">Buka Kelas Kuliah</h2>
            <select
              required
              value={kelasMkId}
              onChange={(e) => setKelasMkId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="">-- Pilih Mata Kuliah --</option>
              {mks.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.kodeMk} — {m.namaMk}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                required
                value={kelasTaId}
                onChange={(e) => setKelasTaId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="">-- Tahun Akademik --</option>
                {tahuns.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama}
                  </option>
                ))}
              </select>
              <select
                required
                value={kelasDosenId}
                onChange={(e) => setKelasDosenId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="">-- Dosen Pengampu --</option>
                {dosenProfiles.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nama} ({d.nidn})
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Nama Kelas (cth. A)"
              value={namaKelas}
              onChange={(e) => setNamaKelas(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Buka Kelas
            </button>
          </form>

          <form
            onSubmit={handleSiadakImport}
            className="md:col-span-2 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base uppercase">
              Import KRS SIADAK (Batch CSV)
            </h2>
            <p className="text-xs text-zinc-500">
              Format per baris: <code>nim,kode_mk,kode_tahun_akademik,nama_kelas</code> (contoh:{' '}
              <code>202601001,MNJ101,20261,A</code>).
            </p>
            <textarea
              required
              rows={3}
              value={siadakText}
              onChange={(e) => setSiadakText(e.target.value)}
              placeholder="202601001,MNJ101,20261,A"
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-mono"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Import KRS Batch
            </button>
          </form>

          <AdminKelasManageSection
            prodis={prodis}
            dosenProfiles={dosenProfiles}
            onError={setError}
            onNotice={setNotice}
          />
        </div>
      )}

      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateUser}
            className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base uppercase">Tambah Akun Sivitas</h2>
            <select
              value={userType}
              onChange={(e) => setUserType(e.target.value as 'mahasiswa' | 'dosen')}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs font-bold"
            >
              <option value="mahasiswa">Mahasiswa</option>
              <option value="dosen">Dosen</option>
            </select>
            <input
              type="text"
              required
              placeholder="Nama Lengkap"
              value={uNama}
              onChange={(e) => setUNama(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={uEmail}
              onChange={(e) => setUEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <input
              type="password"
              required
              placeholder="Password (min. 8)"
              value={uPass}
              onChange={(e) => setUPass(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <input
              type="text"
              required
              placeholder={userType === 'mahasiswa' ? 'NIM' : 'NIDN'}
              value={uCode}
              onChange={(e) => setUCode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <select
              required
              value={uProdiId}
              onChange={(e) => setUProdiId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              <option value="">-- Pilih Prodi --</option>
              {prodis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.jenjang} {p.namaProdi}
                </option>
              ))}
            </select>
            {userType === 'mahasiswa' && (
              <select
                value={uDosenPaId}
                onChange={(e) => setUDosenPaId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              >
                <option value="">-- Dosen PA (Opsional) --</option>
                {users
                  .filter((u) => u.dosenProfile)
                  .map((d) => (
                    <option key={d.dosenProfile!.id} value={d.dosenProfile!.id}>
                      {d.namaLengkap} (NIDN {d.dosenProfile!.nidn})
                    </option>
                  ))}
              </select>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Buat Akun
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <strong>{u.namaLengkap}</strong> ({u.email})
                  <div className="font-mono text-[11px] text-zinc-500">
                    Role: {u.primaryRole}
                    {u.mahasiswaProfile ? ` • NIM ${u.mahasiswaProfile.nim}` : ''}
                    {u.dosenProfile ? ` • NIDN ${u.dosenProfile.nidn}` : ''}
                  </div>
                  {u.mahasiswaProfile && (
                    <div className="mt-1.5">
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) void handleAssignDosenPa(u.id, e.target.value);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-zinc-300 text-[11px]"
                      >
                        <option value="">-- Tugaskan / Ubah Dosen PA --</option>
                        {users
                          .filter((d) => d.dosenProfile)
                          .map((d) => (
                            <option key={d.dosenProfile!.id} value={d.dosenProfile!.id}>
                              PA: {d.namaLengkap}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleUser(u)}
                  className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer ${
                    u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {u.isActive ? 'Aktif' : 'Non-Aktif'}
                </button>
              </div>
            ))}
            <div className="text-[11px] font-mono text-zinc-400">
              Total role didukung: {USER_ROLES.join(', ')}
            </div>
          </div>
        </div>
      )}

      {tab === 'pmb' && (
        <div className="space-y-3">
          {applicants.map((a) => (
            <div
              key={a.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#DC171F]">{a.noPendaftaran}</span>
                  {a.isRpl && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-mono text-[10px] font-bold">
                      RPL
                    </span>
                  )}
                </div>
                <div className="font-display font-bold text-base">{a.namaLengkap}</div>
                <div className="text-zinc-500">
                  {a.email} • {a.prodiPilihan1?.namaProdi ?? '-'}
                  {a.prodiPilihan2 ? ` / Alt: ${a.prodiPilihan2.namaProdi}` : ''} • Status:{' '}
                  <strong className="uppercase">{a.status}</strong>
                  {a.cbtScore !== null && a.cbtScore !== undefined
                    ? ` • CBT: ${a.cbtScore}`
                    : ''}
                </div>
                <div className="flex flex-wrap gap-2 mt-1 font-mono text-[10px]">
                  {a.ktpUrl && (
                    <span className="px-2 py-0.5 rounded bg-[#F7F5F0]">KTP ✓</span>
                  )}
                  {a.ijazahUrl && (
                    <span className="px-2 py-0.5 rounded bg-[#F7F5F0]">Ijazah ✓</span>
                  )}
                  {a.pasFotoUrl && (
                    <span className="px-2 py-0.5 rounded bg-[#F7F5F0]">Foto ✓</span>
                  )}
                  {a.transkripRplUrl && (
                    <span className="px-2 py-0.5 rounded bg-[#F7F5F0]">Transkrip RPL ✓</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {['verified', 'pending_payment', 'selection_test', 'revision_needed'].includes(
                  a.status
                ) && (
                  <>
                    <input
                      type="text"
                      placeholder="Catatan seleksi / revisi..."
                      value={pmbNote[a.id] ?? ''}
                      onChange={(e) => setPmbNote((p) => ({ ...p, [a.id]: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                    />
                    <button
                      type="button"
                      onClick={() => void handleReviewPmb(a.id, 'revision_needed')}
                      className="px-3 py-2 rounded-full bg-amber-600 text-white font-mono font-bold uppercase cursor-pointer"
                    >
                      Minta Revisi
                    </button>
                    {a.period?.requiresCbt && a.status === 'verified' && (
                      <button
                        type="button"
                        onClick={() => void handleReviewPmb(a.id, 'selection_test')}
                        className="px-3 py-2 rounded-full bg-[#DC171F] text-white font-mono font-bold uppercase cursor-pointer"
                      >
                        Jadwalkan CBT
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleReviewPmb(a.id, 'passed')}
                      className="px-3.5 py-2 rounded-full bg-emerald-700 text-white font-mono font-bold uppercase cursor-pointer"
                    >
                      Luluskan
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReviewPmb(a.id, 'rejected')}
                      className="px-3.5 py-2 rounded-full bg-red-600 text-white font-mono font-bold uppercase cursor-pointer"
                    >
                      Tolak
                    </button>
                  </>
                )}
                {(a.status === 'passed' || a.status === 're_registered') && (
                  <>
                    {a.prodiPilihan2 && a.prodiPilihan1 && (
                      <select
                        value={convertProdi[a.id] ?? a.prodiPilihan1.id}
                        onChange={(e) =>
                          setConvertProdi((p) => ({ ...p, [a.id]: e.target.value }))
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                      >
                        <option value={a.prodiPilihan1.id}>
                          Pil. 1: {a.prodiPilihan1.namaProdi}
                        </option>
                        <option value={a.prodiPilihan2.id}>
                          Pil. 2: {a.prodiPilihan2.namaProdi}
                        </option>
                      </select>
                    )}
                    <input
                      type="text"
                      placeholder="NIM baru"
                      value={convertNim[a.id] ?? ''}
                      onChange={(e) => setConvertNim((p) => ({ ...p, [a.id]: e.target.value }))}
                      className="w-32 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                    />
                    <input
                      type="text"
                      placeholder="Password awal"
                      value={convertPass[a.id] ?? 'Stiepi2026!'}
                      onChange={(e) => setConvertPass((p) => ({ ...p, [a.id]: e.target.value }))}
                      className="w-32 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                    />
                    <button
                      type="button"
                      onClick={() => void handleConvertPmb(a.id)}
                      className="px-3.5 py-2 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
                    >
                      Konversi NIM
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'layanan' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-lg uppercase">Tiket PPID &amp; Helpdesk</h2>
            {tickets.map((t) => (
              <div
                key={t.id}
                className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-2 text-xs"
              >
                <div className="flex justify-between font-mono font-bold">
                  <span>{t.ticketNumber}</span>
                  <span className="uppercase">{t.status}</span>
                </div>
                <div className="font-bold">{t.subjek}</div>
                <p className="text-zinc-600">{t.deskripsi}</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Tulis balasan resmi..."
                    value={ticketReply[t.id] ?? t.responseText ?? ''}
                    onChange={(e) => setTicketReply((p) => ({ ...p, [t.id]: e.target.value }))}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                  />
                  <button
                    type="button"
                    onClick={() => void handleRespondTicket(t.id)}
                    className="px-3.5 py-1.5 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
                  >
                    Balas
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="font-display font-bold text-lg uppercase">
              Review Ubah Data Mahasiswa
            </h2>
            {dataChanges.map((dc) => (
              <div
                key={dc.id}
                className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-2 text-xs"
              >
                <div className="flex justify-between font-mono font-bold">
                  <span>{dc.mahasiswa?.nim ?? '-'}</span>
                  <span className="uppercase">{dc.status}</span>
                </div>
                <div>{JSON.stringify(dc.fieldChangesJson)}</div>
                <p className="text-zinc-600">{dc.reason}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void downloadAuthenticatedFile(dc.buktiUrl, 'bukti-ubah-data')}
                    className="font-mono font-bold text-[#DC171F] hover:underline cursor-pointer"
                  >
                    Unduh Bukti
                  </button>
                  {dc.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleReviewDataChange(dc.id, 'approved')}
                        className="px-3 py-1.5 rounded-full bg-emerald-700 text-white font-mono font-bold uppercase cursor-pointer"
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReviewDataChange(dc.id, 'rejected')}
                        className="px-3 py-1.5 rounded-full bg-red-600 text-white font-mono font-bold uppercase cursor-pointer"
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'cms' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form
            onSubmit={handlePublishDoc}
            className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base uppercase">
              Publish Dokumen Pusat Unduh
            </h2>
            <select
              value={docKat}
              onChange={(e) => setDocKat(e.target.value as PublicDocCategory)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              {PUBLIC_DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Judul dokumen"
              value={docJudul}
              onChange={(e) => setDocJudul(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F7F5F0] border border-dashed border-zinc-400 cursor-pointer text-xs">
              <span className="truncate">
                {uploadingDoc ? 'Mengunggah...' : docUrl || 'Upload PDF Dokumen'}
              </span>
              <FileUp className="w-4 h-4 shrink-0" />
              <input
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => void handleUploadPublicDoc(e.target.files?.[0])}
              />
            </label>
            <button
              type="submit"
              disabled={uploadingDoc}
              className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Publish Dokumen
            </button>
          </form>

          <form
            onSubmit={handlePublishPost}
            className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base uppercase">Publish Berita / Agenda</h2>
            <select
              value={postTipe}
              onChange={(e) => setPostTipe(e.target.value as CmsPostType)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            >
              {CMS_POST_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Judul berita/agenda"
              value={postJudul}
              onChange={(e) => setPostJudul(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <input
              type="text"
              required
              placeholder="slug-url-berita"
              value={postSlug}
              onChange={(e) => setPostSlug(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <textarea
              required
              rows={3}
              placeholder="Konten lengkap..."
              value={postKonten}
              onChange={(e) => setPostKonten(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Publish Berita/Agenda
            </button>
          </form>
        </div>
      )}

      {tab === 'kontrol' && (
        <AdminControlBapTab onError={setError} onNotice={setNotice} />
      )}
    </section>
  );
}
