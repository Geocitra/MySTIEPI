import {
  AssignSkemaAssessorSchema,
  CreateSkemaSertifikasiSchema,
  UpdateSkemaSertifikasiSchema,
  type AcademyCategory,
  type CertificateType,
  type ProgramAudience,
  type ProgramKind,
  type SkemaAssignmentRole,
  type TrainingDeliveryMode,
} from '@mystiepi/shared';
import { Award, Banknote, MessageSquare, ShieldCheck, Timer } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminAcademyBillingTab } from '../../components/admin/AdminAcademyBillingTab';
import { AdminAcademyCertTab } from '../../components/admin/AdminAcademyCertTab';
import { AdminAcademyExamTab } from '../../components/admin/AdminAcademyExamTab';
import { AdminAcademySkemaFormCard } from '../../components/admin/AdminAcademySkemaFormCard';
import { AdminAcademySkemaListCard } from '../../components/admin/AdminAcademySkemaListCard';
import { AdminLayananTab } from '../../components/admin/AdminLayananCmsTab';
import {
  adminApi,
  type AdminSkemaItem,
  type AdminTicketItem,
  type AdminUserItem,
} from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

type AcademyTabKey = 'skema' | 'ujian' | 'sertifikat' | 'transaksi' | 'tiket';
const VALID_ACADEMY_TABS: readonly AcademyTabKey[] = [
  'skema',
  'ujian',
  'sertifikat',
  'transaksi',
  'tiket',
];

function parseAcademyTab(raw: string | null): AcademyTabKey {
  return raw && (VALID_ACADEMY_TABS as readonly string[]).includes(raw)
    ? (raw as AcademyTabKey)
    : 'skema';
}

export function AdminAcademyPage() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<AcademyTabKey>(() => parseAcademyTab(searchParams.get('tab')));

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab) {
      const parsed = parseAcademyTab(paramTab);
      setTab((prev) => (prev === parsed ? prev : parsed));
    }
  }, [searchParams]);
  const [skemas, setSkemas] = useState<AdminSkemaItem[]>([]);
  const [assessorsList, setAssessorsList] = useState<AdminUserItem[]>([]);
  const [tickets, setTickets] = useState<AdminTicketItem[]>([]);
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
      const [skRes, userRes, tktRes] = await Promise.all([
        adminApi.listAllSkemasManage(),
        adminApi.listUsers('instruktur_asesor'),
        adminApi.listTickets().catch(() => ({ data: [] as AdminTicketItem[] })),
      ]);
      setSkemas(skRes.data);
      setAssessorsList(Array.isArray(userRes.data) ? userRes.data : []);
      setTickets(tktRes.data);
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

  const activeAcademyMeta = (
    [
      { key: 'skema', label: 'Skema & Asesor', icon: Award },
      { key: 'ujian', label: 'Bank Soal, Ujian & Peserta', icon: Timer },
      { key: 'sertifikat', label: 'Sertifikat Terbit', icon: ShieldCheck },
      { key: 'transaksi', label: 'Transaksi & Akun Asesor', icon: Banknote },
      { key: 'tiket', label: `Tiket PPID (${tickets.length})`, icon: MessageSquare },
    ] as const
  ).find((t) => t.key === tab)!;
  const ActiveAcademyIcon = activeAcademyMeta.icon;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#DC171F]">
            <ActiveAcademyIcon className="w-3.5 h-3.5" />
            <span>Admin Academy &amp; LSP // {activeAcademyMeta.label}</span>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            {activeAcademyMeta.label}
          </h1>
        </div>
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
      ) : tab === 'tiket' ? (
        <AdminLayananTab
          tickets={tickets}
          dataChanges={[]}
          onRefresh={loadSkemas}
          onError={setError}
          onNotice={setNotice}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <AdminAcademySkemaFormCard
            editingSkemaId={editingSkemaId}
            kode={kode}
            setKode={setKode}
            nama={nama}
            setNama={setNama}
            deskripsi={deskripsi}
            setDeskripsi={setDeskripsi}
            kategori={kategori}
            setKategori={setKategori}
            certType={certType}
            setCertType={setCertType}
            programKind={programKind}
            setProgramKind={setProgramKind}
            deliveryMode={deliveryMode}
            setDeliveryMode={setDeliveryMode}
            audience={audience}
            setAudience={setAudience}
            lokasiOffline={lokasiOffline}
            setLokasiOffline={setLokasiOffline}
            jadwalMulai={jadwalMulai}
            setJadwalMulai={setJadwalMulai}
            jadwalSelesai={jadwalSelesai}
            setJadwalSelesai={setJadwalSelesai}
            prereqId={prereqId}
            setPrereqId={setPrereqId}
            externalUrl={externalUrl}
            setExternalUrl={setExternalUrl}
            issuer={issuer}
            setIssuer={setIssuer}
            lspSchemeCode={lspSchemeCode}
            setLspSchemeCode={setLspSchemeCode}
            isCountedForGraduation={isCountedForGraduation}
            setIsCountedForGraduation={setIsCountedForGraduation}
            biaya={biaya}
            setBiaya={setBiaya}
            durasi={durasi}
            setDurasi={setDurasi}
            passingGrade={passingGrade}
            setPassingGrade={setPassingGrade}
            maxAttempts={maxAttempts}
            setMaxAttempts={setMaxAttempts}
            masaBerlakuBulan={masaBerlakuBulan}
            setMasaBerlakuBulan={setMasaBerlakuBulan}
            trainingOptions={trainingOptions}
            onResetForm={resetForm}
            onSubmit={handleSaveSkema}
          />
          <AdminAcademySkemaListCard
            skemas={skemas}
            assessorsList={assessorsList}
            assigningSkemaId={assigningSkemaId}
            onToggleAssignSkema={(id) =>
              setAssigningSkemaId(assigningSkemaId === id ? null : id)
            }
            selectedAssessorUserId={selectedAssessorUserId}
            onChangeSelectedAssessorUserId={setSelectedAssessorUserId}
            assignmentRole={assignmentRole}
            onChangeAssignmentRole={setAssignmentRole}
            onStartEditSkema={startEditSkema}
            onTogglePublish={(s) => void handleTogglePublish(s)}
            onAssignAssessor={(e, id) => void handleAssignAssessor(e, id)}
            onRemoveAssessor={(skemaId, userId) => void handleRemoveAssessor(skemaId, userId)}
          />
        </div>
      )}
    </section>
  );
}
