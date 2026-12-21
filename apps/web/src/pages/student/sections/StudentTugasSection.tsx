import { SubmitTugasSchema } from '@mystiepi/shared';
import { FileText, FileUp, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalPaginationBar } from '../../../components/ui/PortalPaginationBar';
import { downloadAuthenticatedFile } from '../../../lib/api';
import { studentApi, type TugasSubmissionItem } from '../../../lib/studentApi';
import { formatSubmissionStatus } from '../../../lib/uiLabels';
import { validateWithSchema } from '../../../lib/validation';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentTugasSection() {
  const { kelasId, sesiList, tugasList, setError, setNotice } = useStudentClassContext();
  const [submissions, setSubmissions] = useState<Record<string, TugasSubmissionItem | null>>({});
  const [activeTugasId, setActiveTugasId] = useState('');
  const [tugasFileUrl, setTugasFileUrl] = useState('');
  const [tugasSha256, setTugasSha256] = useState('');
  const [uploadingTugas, setUploadingTugas] = useState(false);
  const [submittingTugasId, setSubmittingTugasId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const loadSubmissions = useCallback(async () => {
    const results = await Promise.allSettled(
      tugasList.map(async (t) => {
        const res = await studentApi.getMySubmission(t.id);
        return [t.id, res?.data ?? null] as const;
      })
    );
    const entries = results
      .filter((r): r is PromiseFulfilledResult<readonly [string, TugasSubmissionItem | null]> => r.status === 'fulfilled')
      .map((r) => r.value);
    setSubmissions(Object.fromEntries(entries));
  }, [tugasList]);

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

  const handleUploadTugasFile = async (tugasId: string, file: File | undefined) => {
    if (!file) return;
    setUploadingTugas(true);
    setError(null);
    try {
      const res = await studentApi.uploadTugasFile(file);
      setActiveTugasId(tugasId);
      setTugasFileUrl(res.data.file_url);
      setTugasSha256(res.data.sha256);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah berkas tugas');
    } finally {
      setUploadingTugas(false);
    }
  };

  const handleSubmitTugas = async (tugasId: string) => {
    const parsed = validateWithSchema(SubmitTugasSchema, {
      file_url: tugasFileUrl,
      file_hash: tugasSha256,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    setSubmittingTugasId(tugasId);
    try {
      await studentApi.submitTugas(tugasId, parsed.data);
      setNotice('Tugas berhasil dikumpulkan.');
      setActiveTugasId('');
      setTugasFileUrl('');
      setTugasSha256('');
      await loadSubmissions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pengumpulan tugas gagal');
    } finally {
      setSubmittingTugasId(null);
    }
  };

  const filteredTugas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tugasList.filter((t) => {
      const hasSub = Boolean(submissions[t.id]);
      if (statusFilter === 'pending' && hasSub) return false;
      if (statusFilter === 'submitted' && !hasSub) return false;
      if (!q) return true;
      return t.judul.toLowerCase().includes(q) || t.instruksi.toLowerCase().includes(q);
    });
  }, [tugasList, submissions, search, statusFilter]);

  const pagedTugas = filteredTugas.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      {tugasList.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari judul tugas..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs w-52"
            />
          </div>
          <select
            aria-label="Filter status tugas"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'pending' | 'submitted');
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          >
            <option value="all">Semua Tugas</option>
            <option value="pending">Belum Dikumpulkan</option>
            <option value="submitted">Sudah Dikumpulkan</option>
          </select>
        </div>
      )}

      {filteredTugas.length === 0 ? (
        <p className="text-sm text-zinc-500 bg-white border border-zinc-200 rounded-2xl p-6">
          Belum ada tugas yang cocok di kelas ini.
        </p>
      ) : (
        <>
          {pagedTugas.map((t) => {
          const sub = submissions[t.id];
          const linkedSesi = sesiList.find((s) => s.id === t.sesiId);
          return (
            <div
              key={t.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                    {linkedSesi
                      ? `Pertemuan ${linkedSesi.pertemuanKe}: ${linkedSesi.judul}`
                      : 'Tugas Umum Kelas'}
                  </span>
                  <h3 className="font-display font-bold text-base">{t.judul}</h3>
                </div>
                <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#F7F5F0]">
                  {t.allowLate ? 'Izinkan Terlambat' : 'Tepat Waktu'}
                </span>
              </div>
              <p className="text-xs text-zinc-600">{t.instruksi}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-zinc-500">
                <div>
                  Batas Waktu: {new Date(t.deadlineAt).toLocaleString('id-ID')}
                  {t.allowLate && t.hardCutoffAt && (
                    <span className="ml-2 text-amber-700">
                      • Batas Akhir: {new Date(t.hardCutoffAt).toLocaleString('id-ID')}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {t.lampiranUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        void downloadAuthenticatedFile(t.lampiranUrl!, `lampiran-${t.judul}`).catch(
                          (err) =>
                            setError(err instanceof Error ? err.message : 'Gagal mengunduh lampiran')
                        )
                      }
                      className="inline-flex items-center gap-1 font-bold text-[#DC171F] hover:underline cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Unduh Lampiran Soal
                    </button>
                  )}
                  <Link
                    to={`/elearning/kelas/${kelasId}/izin?targetType=tugas&targetId=${t.id}`}
                    className="font-bold text-zinc-600 hover:text-[#18181B] underline"
                  >
                    Ajukan Perpanjangan Tenggat
                  </Link>
                </div>
              </div>

              {sub ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                  <div className="font-bold text-emerald-800">
                    {formatSubmissionStatus(sub.status)}
                    {sub.nilai ? ` • Nilai: ${sub.nilai}` : ''}
                  </div>
                  {sub.feedbackDosen && (
                    <div className="text-emerald-700">Catatan Dosen: {sub.feedbackDosen}</div>
                  )}
                </div>
              ) : (
                <div className="pt-2 space-y-2">
                  <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-dashed border-zinc-400 cursor-pointer text-xs">
                    <span className="truncate">
                      {uploadingTugas
                        ? 'Mengunggah...'
                        : activeTugasId === t.id && tugasFileUrl
                          ? `Siap kumpul: ${tugasFileUrl}`
                          : 'Pilih berkas tugas (PDF/DOCX)'}
                    </span>
                    <FileUp className="w-4 h-4 shrink-0" />
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => void handleUploadTugasFile(t.id, e.target.files?.[0])}
                    />
                  </label>
                  {activeTugasId === t.id && tugasFileUrl && (
                    <button
                      type="button"
                      disabled={submittingTugasId === t.id}
                      onClick={() => void handleSubmitTugas(t.id)}
                      className="px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
                    >
                      {submittingTugasId === t.id ? 'Mengirim...' : 'Kumpulkan Sekarang'}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
          <PortalPaginationBar
            page={page}
            pageSize={pageSize}
            totalItems={filteredTugas.length}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
