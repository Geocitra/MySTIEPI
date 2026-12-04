import {
  ACADEMY_CATEGORIES,
  AssignSkemaAssessorSchema,
  CERTIFICATE_TYPES,
  CreateSkemaSertifikasiSchema,
  PROGRAM_AUDIENCES,
  PROGRAM_KINDS,
  TRAINING_DELIVERY_MODES,
  UpdateSkemaSertifikasiSchema,
  type AcademyCategory,
  type CertificateType,
  type ProgramAudience,
  type ProgramKind,
  type SkemaAssignmentRole,
  type TrainingDeliveryMode,
} from '@mystiepi/shared';
import {
  Award,
  Banknote,
  Edit3,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Timer,
  UserPlus,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminAcademyBillingTab } from '../../components/admin/AdminAcademyBillingTab';
import { AdminAcademyCertTab } from '../../components/admin/AdminAcademyCertTab';
import { AdminAcademyExamTab } from '../../components/admin/AdminAcademyExamTab';
import { adminApi, type AdminSkemaItem, type AdminUserItem } from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

export function AdminAcademyPage() {
  const [tab, setTab] = useState<'skema' | 'ujian' | 'sertifikat' | 'transaksi'>('skema');
  const [skemas, setSkemas] = useState<AdminSkemaItem[]>([]);
  const [assessorsList, setAssessorsList] = useState<AdminUserItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create / Edit Skema state
  const [editingSkemaId, setEditingSkemaId] = useState<string | null>(null);
  const [kode, setKode] = useState('');
  const [nama, setNama] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [kategori, setKategori] = useState<AcademyCategory>('FINANCE_ACCOUNTING');
  const [certType, setCertType] = useState<CertificateType>('COURSE_COMPLETION');
  const [programKind, setProgramKind] = useState<ProgramKind>('PELATIHAN');
  const [deliveryMode, setDeliveryMode] = useState<TrainingDeliveryMode>('ONLINE');
  const [audience, setAudience] = useState<ProgramAudience>('MAHASISWA_ONLY');
  const [lokasiOffline, setLokasiOffline] = useState('');
  const [jadwalMulai, setJadwalMulai] = useState('');
  const [jadwalSelesai, setJadwalSelesai] = useState('');
  const [prereqId, setPrereqId] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [issuer, setIssuer] = useState('STIEPI Academy');
  const [lspSchemeCode, setLspSchemeCode] = useState('');
  const [isCountedForGraduation, setIsCountedForGraduation] = useState(true);
  const [biaya, setBiaya] = useState(0);
  const [durasi, setDurasi] = useState(60);
  const [passingGrade, setPassingGrade] = useState(75);
  const [maxAttempts, setMaxAttempts] = useState(2);
  const [masaBerlakuBulan, setMasaBerlakuBulan] = useState('');

  // Assign assessor state per skema
  const [assigningSkemaId, setAssigningSkemaId] = useState<string | null>(null);
  const [selectedAssessorUserId, setSelectedAssessorUserId] = useState('');
  const [assignmentRole, setAssignmentRole] = useState<SkemaAssignmentRole>('ASESOR');

  const loadSkemas = useCallback(async () => {
    setError(null);
    try {
      const [skRes, userRes] = await Promise.all([
        adminApi.listAllSkemasManage(),
        adminApi.listUsers('instruktur_asesor'),
      ]);
      setSkemas(skRes.data);
      setAssessorsList(userRes.data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat manajemen skema');
    }
  }, []);

  useEffect(() => {
    void loadSkemas();
  }, [loadSkemas]);

  const trainingOptions = skemas.filter(
    (s) => s.programKind === 'PELATIHAN' && s.id !== editingSkemaId
  );

  const resetForm = () => {
    setEditingSkemaId(null);
    setKode('');
    setNama('');
    setDeskripsi('');
    setKategori('FINANCE_ACCOUNTING');
    setCertType('COURSE_COMPLETION');
    setProgramKind('PELATIHAN');
    setDeliveryMode('ONLINE');
    setAudience('MAHASISWA_ONLY');
    setLokasiOffline('');
    setJadwalMulai('');
    setJadwalSelesai('');
    setPrereqId('');
    setExternalUrl('');
    setIssuer('STIEPI Academy');
    setLspSchemeCode('');
    setIsCountedForGraduation(true);
    setBiaya(0);
    setDurasi(60);
    setPassingGrade(75);
    setMaxAttempts(2);
    setMasaBerlakuBulan('');
  };

  const startEditSkema = (s: AdminSkemaItem) => {
    setEditingSkemaId(s.id);
    setKode(s.kodeSkema);
    setNama(s.namaSkema);
    setDeskripsi(s.deskripsi ?? '');
    setKategori(s.academyCategory);
    setCertType(s.certificateType);
    setProgramKind(s.programKind);
    setDeliveryMode(s.deliveryMode);
    setAudience(s.targetAudience);
    setLokasiOffline(s.lokasiOffline ?? '');
    setJadwalMulai(s.jadwalMulai ? s.jadwalMulai.slice(0, 16) : '');
    setJadwalSelesai(s.jadwalSelesai ? s.jadwalSelesai.slice(0, 16) : '');
    setPrereqId(s.prerequisiteSkemaId ?? '');
    setExternalUrl(s.externalPortalUrl ?? '');
    setIssuer(s.issuerName);
    setLspSchemeCode(s.lspSchemeCode ?? '');
    setIsCountedForGraduation(s.isCountedForGraduation ?? true);
    setBiaya(Number(s.biaya));
    setDurasi(s.durasiMenit);
    setPassingGrade(Number(s.passingGrade ?? 75));
    setMaxAttempts(s.maxAttempts ?? 2);
    setMasaBerlakuBulan(s.masaBerlakuBulan ? String(s.masaBerlakuBulan) : '');
  };

  const handleSaveSkema = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (editingSkemaId) {
      const parsed = validateWithSchema(UpdateSkemaSertifikasiSchema, {
        nama_skema: nama,
        deskripsi: deskripsi.trim() || null,
        academy_category: kategori,
        certificate_type: certType,
        program_kind: programKind,
        delivery_mode: deliveryMode,
        target_audience: audience,
        lokasi_offline: deliveryMode === 'ONLINE' ? null : lokasiOffline.trim() || null,
        jadwal_mulai: jadwalMulai ? new Date(jadwalMulai) : null,
        jadwal_selesai: jadwalSelesai ? new Date(jadwalSelesai) : null,
        prerequisite_skema_id: prereqId || null,
        external_portal_url: externalUrl.trim() || null,
        issuer_name: issuer,
        lsp_scheme_code: lspSchemeCode.trim() || null,
        is_counted_for_graduation: isCountedForGraduation,
        biaya,
        durasi_menit: durasi,
        passing_grade: passingGrade,
        max_attempts: maxAttempts,
        masa_berlaku_bulan: masaBerlakuBulan ? Number(masaBerlakuBulan) : null,
      });
      if ('message' in parsed) return setError(parsed.message);
      try {
        await adminApi.updateSkema(editingSkemaId, parsed.data);
        setNotice('Perubahan skema berhasil disimpan.');
        resetForm();
        await loadSkemas();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memperbarui skema');
      }
      return;
    }

    const parsed = validateWithSchema(CreateSkemaSertifikasiSchema, {
      kode_skema: kode,
      nama_skema: nama,
      ...(deskripsi.trim() ? { deskripsi: deskripsi.trim() } : {}),
      academy_category: kategori,
      certificate_type: certType,
      program_kind: programKind,
      delivery_mode: deliveryMode,
      target_audience: audience,
      ...(lokasiOffline.trim() ? { lokasi_offline: lokasiOffline.trim() } : {}),
      ...(jadwalMulai ? { jadwal_mulai: new Date(jadwalMulai) } : {}),
      ...(jadwalSelesai ? { jadwal_selesai: new Date(jadwalSelesai) } : {}),
      ...(prereqId ? { prerequisite_skema_id: prereqId } : {}),
      ...(externalUrl.trim() ? { external_portal_url: externalUrl.trim() } : {}),
      issuer_name: issuer,
      ...(lspSchemeCode.trim() ? { lsp_scheme_code: lspSchemeCode.trim() } : {}),
      is_counted_for_graduation: isCountedForGraduation,
      biaya,
      durasi_menit: durasi,
      passing_grade: passingGrade,
      max_attempts: maxAttempts,
      ...(masaBerlakuBulan ? { masa_berlaku_bulan: Number(masaBerlakuBulan) } : {}),
      is_published: true,
    });
    if ('message' in parsed) return setError(parsed.message);

    try {
      await adminApi.createSkema(parsed.data);
      setNotice('Skema pelatihan / sertifikasi LSP berhasil dibuat.');
      resetForm();
      await loadSkemas();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat skema');
    }
  };

  const handleTogglePublish = async (s: AdminSkemaItem) => {
    setError(null);
    try {
      await adminApi.togglePublishSkema(s.id, !s.isPublished);
      await loadSkemas();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status publish');
    }
  };

  const handleAssignAssessor = async (e: FormEvent, skemaId: string) => {
    e.preventDefault();
    const parsed = validateWithSchema(AssignSkemaAssessorSchema, {
      user_id: selectedAssessorUserId,
      assignment_role: assignmentRole,
    });
    if ('message' in parsed) return setError(parsed.message);
    setError(null);
    setNotice(null);
    try {
      await adminApi.assignSkemaAssessor(skemaId, parsed.data);
      setNotice('Instruktur / Asesor berhasil ditugaskan ke skema.');
      setSelectedAssessorUserId('');
      await loadSkemas();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menugaskan asesor');
    }
  };

  const handleRemoveAssessor = async (skemaId: string, userId: string) => {
    setError(null);
    setNotice(null);
    try {
      await adminApi.removeSkemaAssessor(skemaId, userId);
      setNotice('Penugasan instruktur/asesor dihapus.');
      await loadSkemas();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus penugasan asesor');
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
          Admin Academy: Lembaga Pelatihan &amp; LSP
        </h1>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('skema')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            tab === 'skema' ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-700'
          }`}
        >
          <Award className="w-3.5 h-3.5" /> Skema &amp; Asesor
        </button>
        <button
          type="button"
          onClick={() => setTab('ujian')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            tab === 'ujian' ? 'bg-[#1D4ED8] text-white' : 'bg-[#F7F5F0] text-zinc-700'
          }`}
        >
          <Timer className="w-3.5 h-3.5" /> Bank Soal, Ujian &amp; Peserta
        </button>
        <button
          type="button"
          onClick={() => setTab('sertifikat')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            tab === 'sertifikat' ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-700'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" /> Sertifikat Terbit
        </button>
        <button
          type="button"
          onClick={() => setTab('transaksi')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
            tab === 'transaksi' ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0] text-zinc-700'
          }`}
        >
          <Banknote className="w-3.5 h-3.5" /> Transaksi &amp; Akun Asesor
        </button>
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

      {tab === 'ujian' ? (
        <AdminAcademyExamTab skemas={skemas} onError={setError} onNotice={setNotice} />
      ) : tab === 'sertifikat' ? (
        <AdminAcademyCertTab skemas={skemas} onError={setError} onNotice={setNotice} />
      ) : tab === 'transaksi' ? (
        <AdminAcademyBillingTab
          onError={setError}
          onNotice={setNotice}
          onAssessorCreated={() => void loadSkemas()}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSkema}
            className="lg:col-span-5 bg-white border border-zinc-200 rounded-3xl p-6 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="font-display font-bold text-lg uppercase">
                  {editingSkemaId ? 'Edit Skema' : 'Buat Program Pelatihan / LSP'}
                </h2>
              </div>
              {editingSkemaId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-100 font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  <X className="w-3 h-3" /> Batal
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                disabled={Boolean(editingSkemaId)}
                placeholder="Kode (cth. TRN-01)"
                value={kode}
                onChange={(e) => setKode(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 disabled:opacity-60"
              />
              <select
                value={programKind}
                onChange={(e) => setProgramKind(e.target.value as ProgramKind)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 font-bold"
              >
                {PROGRAM_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              required
              placeholder="Nama Program / Skema"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />

            <textarea
              rows={2}
              placeholder="Deskripsi program / unit kompetensi (opsional)"
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={deliveryMode}
                onChange={(e) => setDeliveryMode(e.target.value as TrainingDeliveryMode)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              >
                {TRAINING_DELIVERY_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as ProgramAudience)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              >
                {PROGRAM_AUDIENCES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            {deliveryMode !== 'ONLINE' && (
              <input
                type="text"
                required
                placeholder="Lokasi Offline (wajib untuk OFFLINE/BLENDED)"
                value={lokasiOffline}
                onChange={(e) => setLokasiOffline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[10px] text-zinc-500 mb-1">
                  Jadwal Mulai
                </label>
                <input
                  type="datetime-local"
                  value={jadwalMulai}
                  onChange={(e) => setJadwalMulai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-zinc-500 mb-1">
                  Jadwal Selesai
                </label>
                <input
                  type="datetime-local"
                  value={jadwalSelesai}
                  onChange={(e) => setJadwalSelesai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as AcademyCategory)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              >
                {ACADEMY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={certType}
                onChange={(e) => setCertType(e.target.value as CertificateType)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              >
                {CERTIFICATE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {programKind === 'SERTIFIKASI_LSP' && (
              <div className="space-y-2">
                <select
                  value={prereqId}
                  onChange={(e) => setPrereqId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                >
                  <option value="">-- Prasyarat Pelatihan (Opsional) --</option>
                  {trainingOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.kodeSkema} — {t.namaSkema}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Kode Skema BNSP / LSP (opsional)"
                  value={lspSchemeCode}
                  onChange={(e) => setLspSchemeCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                />
              </div>
            )}

            <input
              type="url"
              placeholder="URL Portal Umum Eksternal (opsional)"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
            />

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Issuer"
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
              <input
                type="number"
                min={0}
                placeholder="Biaya (Rp)"
                value={biaya}
                onChange={(e) => setBiaya(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
              <input
                type="number"
                min={5}
                placeholder="Durasi (mnt)"
                value={durasi}
                onChange={(e) => setDurasi(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={1}
                max={100}
                placeholder="Passing Grade"
                value={passingGrade}
                onChange={(e) => setPassingGrade(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
              <input
                type="number"
                min={1}
                max={10}
                placeholder="Max Attempt"
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
              <input
                type="number"
                min={1}
                max={120}
                placeholder="Berlaku (bln)"
                value={masaBerlakuBulan}
                onChange={(e) => setMasaBerlakuBulan(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-zinc-700">
              <input
                type="checkbox"
                checked={isCountedForGraduation}
                onChange={(e) => setIsCountedForGraduation(e.target.checked)}
              />
              Dihitung sebagai syarat kelulusan mahasiswa (Four Future Assets)
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase cursor-pointer"
            >
              {editingSkemaId ? 'Simpan Perubahan Skema' : 'Simpan Skema'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="font-display font-bold text-lg uppercase">
                Daftar Skema Pelatihan &amp; LSP
              </h2>
            </div>

            <div className="space-y-3">
              {skemas.map((s) => (
                <div
                  key={s.id}
                  className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-3 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap gap-1.5 font-mono text-[10px] font-bold uppercase">
                        <span className="px-2 py-0.5 rounded-full bg-[#F7F5F0]">{s.kodeSkema}</span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8]">
                          {s.programKind}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-zinc-100">{s.deliveryMode}</span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                          {s.targetAudience}
                        </span>
                      </div>
                      <div className="font-display font-bold text-sm">{s.namaSkema}</div>
                      {s.lokasiOffline && (
                        <div className="text-zinc-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {s.lokasiOffline}
                        </div>
                      )}
                      <div className="font-mono text-[11px] text-zinc-500">
                        Peserta: {s._count?.enrollments ?? 0} • Soal: {s._count?.bankSoals ?? 0} •
                        Ujian: {s._count?.exams ?? 0} • Sertifikat: {s._count?.certificates ?? 0}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditSkema(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F7F5F0] border border-zinc-300 font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAssigningSkemaId(assigningSkemaId === s.id ? null : s.id)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-50 text-[#1D4ED8] font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        <UserPlus className="w-3 h-3" /> Asesor ({s.assessors?.length ?? 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(s)}
                        className={`px-3.5 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer ${
                          s.isPublished
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-zinc-200 text-zinc-700'
                        }`}
                      >
                        {s.isPublished ? 'Published' : 'Draft'}
                      </button>
                    </div>
                  </div>

                  {s.assessors && s.assessors.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-100">
                      {s.assessors.map((a) => (
                        <span
                          key={a.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F7F5F0] border border-zinc-200 font-mono text-[10px]"
                        >
                          [{a.assignmentRole}] {a.user.namaLengkap}
                          <button
                            type="button"
                            onClick={() => void handleRemoveAssessor(s.id, a.userId)}
                            className="text-red-600 font-bold cursor-pointer"
                            title="Hapus penugasan"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {assigningSkemaId === s.id && (
                    <form
                      onSubmit={(e) => void handleAssignAssessor(e, s.id)}
                      className="pt-2 border-t border-zinc-200 flex flex-col sm:flex-row gap-2"
                    >
                      <select
                        required
                        value={selectedAssessorUserId}
                        onChange={(e) => setSelectedAssessorUserId(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                      >
                        <option value="">-- Pilih Instruktur / Asesor --</option>
                        {assessorsList.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.namaLengkap} ({u.email})
                          </option>
                        ))}
                      </select>
                      <select
                        value={assignmentRole}
                        onChange={(e) => setAssignmentRole(e.target.value as SkemaAssignmentRole)}
                        className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300"
                      >
                        <option value="ASESOR">ASESOR LSP</option>
                        <option value="INSTRUKTUR">INSTRUKTUR</option>
                      </select>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-full bg-[#1D4ED8] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        Tugaskan
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
