import { UpsertNilaiAkhirSchema } from '@mystiepi/shared';
import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { lecturerApi } from '../../../lib/lecturerApi';
import { validateWithSchema } from '../../../lib/validation';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerNilaiSection() {
  const { kelas, enrollments, refreshBaseData, setError, setNotice } = useLecturerClassContext();
  const isUtTuton = kelas?.gradingMode === 'UT_TUTON';

  const [nilaiInputs, setNilaiInputs] = useState<
    Record<string, { presensi: string; diskusi: string; tugas: string; uts: string; uas: string }>
  >({});
  const [activityRefs, setActivityRefs] = useState<
    Record<
      string,
      {
        forum_sesi_replied: number;
        forum_sesi_total: number;
        materials_accessed: number;
        materials_total: number;
      }
    >
  >({});

  useEffect(() => {
    const nextNilai: Record<
      string,
      { presensi: string; diskusi: string; tugas: string; uts: string; uas: string }
    > = {};
    for (const enr of enrollments) {
      nextNilai[enr.id] = {
        presensi: enr.nilaiAkhir?.skorPresensi ?? '0',
        diskusi: enr.nilaiAkhir?.skorDiskusi ?? '0',
        tugas: enr.nilaiAkhir?.skorTugas ?? '0',
        uts: enr.nilaiAkhir?.skorUts ?? '0',
        uas: enr.nilaiAkhir?.skorUas ?? '0',
      };
    }
    setNilaiInputs(nextNilai);
  }, [enrollments]);

  const handleLoadSuggested = async (enrollmentId: string) => {
    setError(null);
    try {
      const res = await lecturerApi.getSuggestedGrades(enrollmentId);
      setNilaiInputs((prev) => ({
        ...prev,
        [enrollmentId]: {
          presensi: String(res.data.skor_presensi),
          diskusi: String(res.data.skor_diskusi ?? 0),
          tugas: String(res.data.skor_tugas),
          uts: String(res.data.skor_uts),
          uas: String(res.data.skor_uas),
        },
      }));
      if (res.data.aktivitas_summary) {
        setActivityRefs((prev) => ({ ...prev, [enrollmentId]: res.data.aktivitas_summary! }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghitung nilai rekomendasi');
    }
  };

  const handleSaveNilai = async (enrollmentId: string) => {
    const cur = nilaiInputs[enrollmentId];
    if (!cur) return;
    const parsed = validateWithSchema(UpsertNilaiAkhirSchema, {
      skor_presensi: cur.presensi,
      skor_diskusi: cur.diskusi,
      skor_tugas: cur.tugas,
      skor_uts: cur.uts,
      skor_uas: cur.uas,
    });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setNotice(null);
    try {
      await lecturerApi.upsertNilaiAkhir(enrollmentId, parsed.data);
      setNotice('Draf nilai akhir berhasil disimpan.');
      await refreshBaseData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan nilai akhir');
    }
  };

  const handleFinalizeNilai = async (nilaiId: string) => {
    setError(null);
    setNotice(null);
    try {
      await lecturerApi.finalizeNilaiAkhir(nilaiId);
      setNotice('Nilai akhir berhasil difinalisasi ke transkrip mahasiswa.');
      await refreshBaseData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memfinalisasi nilai');
    }
  };

  const approvedEnrollments = enrollments.filter((e) => e.status === 'approved');
  const fields = isUtTuton
    ? (['presensi', 'diskusi', 'tugas', 'uas'] as const)
    : (['presensi', 'tugas', 'uts', 'uas'] as const);

  const handleExportGradesCsv = () => {
    const header = ['NIM', 'Nama', 'Presensi', 'Diskusi', 'Tugas', 'UTS', 'UAS', 'Nilai Akhir', 'Huruf', 'Status'];
    const rows = approvedEnrollments.map((enr) => {
      const n = enr.nilaiAkhir;
      return [
        enr.mahasiswa.nim,
        `"${enr.mahasiswa.user.namaLengkap.replace(/"/g, '""')}"`,
        n?.skorPresensi ?? '0',
        n?.skorDiskusi ?? '0',
        n?.skorTugas ?? '0',
        n?.skorUts ?? '0',
        n?.skorUas ?? '0',
        n?.skorTotal ?? '',
        n?.nilaiHuruf ?? '',
        n?.isFinalized ? 'FINAL' : 'DRAFT',
      ].join(',');
    });
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-nilai-${kelas?.mataKuliah.kodeMk ?? 'kelas'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {isUtTuton ? (
          <div className="flex-1 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 font-mono">
            Mode Penilaian Kelas: <strong>UT_TUTON</strong> — 20% Presensi + 30% Diskusi + 50% Tugas
            (Kontribusi {kelas?.tutonContributionPercent ?? 30}% jika UAS ≥{' '}
            {kelas?.minUasForTuton ?? 30}).
          </div>
        ) : (
          <div className="text-xs font-mono uppercase text-zinc-500">
            Ledger Penilaian Kelas ({approvedEnrollments.length} mahasiswa)
          </div>
        )}
        {approvedEnrollments.length > 0 && (
          <button
            type="button"
            onClick={handleExportGradesCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-zinc-300 text-xs font-mono font-bold uppercase text-zinc-700 hover:border-[#18181B] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Ledger Nilai (CSV)
          </button>
        )}
      </div>
      {approvedEnrollments.length === 0 ? (
        <p className="text-sm text-zinc-500">Belum ada mahasiswa terdaftar aktif di kelas ini.</p>
      ) : (
        approvedEnrollments.map((enr) => {
          const vals = nilaiInputs[enr.id] ?? {
            presensi: '0',
            diskusi: '0',
            tugas: '0',
            uts: '0',
            uas: '0',
          };
          const locked = Boolean(enr.nilaiAkhir?.isFinalized);
          return (
            <div
              key={enr.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-sm">{enr.mahasiswa.user.namaLengkap}</strong> (
                  {enr.mahasiswa.nim})
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {activityRefs[enr.id] && (
                    <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      Diskusi Sesi: {activityRefs[enr.id].forum_sesi_replied}/
                      {activityRefs[enr.id].forum_sesi_total} • Materi:{' '}
                      {activityRefs[enr.id].materials_accessed}/
                      {activityRefs[enr.id].materials_total}
                    </span>
                  )}
                  {isUtTuton && enr.nilaiAkhir?.skorTuton && (
                    <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Tuton: {enr.nilaiAkhir.skorTuton}
                    </span>
                  )}
                  {enr.nilaiAkhir && (
                    <span className="font-mono font-bold px-3 py-1 rounded-full bg-[#F7F5F0]">
                      Total: {enr.nilaiAkhir.skorTotal} ({enr.nilaiAkhir.nilaiHuruf}) •{' '}
                      {locked ? 'TERKUNCI (FINAL)' : 'DRAF'}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                {fields.map((field) => (
                  <div key={field}>
                    <label className="block font-mono text-[10px] uppercase text-zinc-500">
                      {field}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={locked}
                      value={vals[field]}
                      onChange={(e) =>
                        setNilaiInputs((p) => ({
                          ...p,
                          [enr.id]: { ...vals, [field]: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-zinc-300"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => void handleLoadSuggested(enr.id)}
                  className="px-3 py-2 rounded-full border border-zinc-300 font-mono font-bold uppercase hover:bg-[#F7F5F0] disabled:opacity-40 cursor-pointer"
                >
                  Hitung Otomatis
                </button>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => void handleSaveNilai(enr.id)}
                    className="flex-1 px-3 py-2 rounded-full bg-[#18181B] text-white font-mono font-bold uppercase disabled:opacity-40 cursor-pointer"
                  >
                    Simpan
                  </button>
                  {enr.nilaiAkhir && !locked && (
                    <button
                      type="button"
                      onClick={() => void handleFinalizeNilai(enr.nilaiAkhir!.id)}
                      className="px-3 py-2 rounded-full bg-[#DC171F] text-white font-mono font-bold uppercase cursor-pointer"
                    >
                      Finalisasi
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
