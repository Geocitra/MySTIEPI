import { UpsertNilaiAkhirSchema } from '@mystiepi/shared';
import { useEffect, useState } from 'react';
import { lecturerApi } from '../../../lib/lecturerApi';
import { validateWithSchema } from '../../../lib/validation';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerNilaiSection() {
  const { enrollments, refreshBaseData, setError, setNotice } = useLecturerClassContext();

  const [nilaiInputs, setNilaiInputs] = useState<
    Record<string, { presensi: string; tugas: string; uts: string; uas: string }>
  >({});

  useEffect(() => {
    const nextNilai: Record<
      string,
      { presensi: string; tugas: string; uts: string; uas: string }
    > = {};
    for (const enr of enrollments) {
      nextNilai[enr.id] = {
        presensi: enr.nilaiAkhir?.skorPresensi ?? '0',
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
          tugas: String(res.data.skor_tugas),
          uts: String(res.data.skor_uts),
          uas: String(res.data.skor_uas),
        },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghitung nilai rekomendasi');
    }
  };

  const handleSaveNilai = async (enrollmentId: string) => {
    const cur = nilaiInputs[enrollmentId];
    if (!cur) return;
    const parsed = validateWithSchema(UpsertNilaiAkhirSchema, {
      skor_presensi: cur.presensi,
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

  return (
    <div className="space-y-3">
      {approvedEnrollments.length === 0 ? (
        <p className="text-sm text-zinc-500">Belum ada mahasiswa terdaftar aktif di kelas ini.</p>
      ) : (
        approvedEnrollments.map((enr) => {
          const vals = nilaiInputs[enr.id] ?? {
            presensi: '0',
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
                {enr.nilaiAkhir && (
                  <span className="font-mono font-bold px-3 py-1 rounded-full bg-[#F7F5F0]">
                    Total: {enr.nilaiAkhir.skorTotal} ({enr.nilaiAkhir.nilaiHuruf}) •{' '}
                    {locked ? 'TERKUNCI (FINAL)' : 'DRAF'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                {(['presensi', 'tugas', 'uts', 'uas'] as const).map((field) => (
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
