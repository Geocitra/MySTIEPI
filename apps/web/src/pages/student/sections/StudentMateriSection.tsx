import { Bot, FileText, Layers, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StudentSubModulList } from '../../../components/student/sesi/StudentSubModulList';
import { VideoPlayerModal } from '../../../components/student/sesi/VideoPlayerModal';
import { openStudentMaterialItem } from '../../../lib/studentMaterialActions';
import { studentApi, type BahanAjarItem } from '../../../lib/studentApi';
import { formatBahanAjarType } from '../../../lib/uiLabels';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentMateriSection() {
  const { kelasId, sesiList = [], refreshClassData, setError } = useStudentClassContext();
  const [rbvList, setRbvList] = useState<BahanAjarItem[]>([]);
  const [videoModal, setVideoModal] = useState<{ title: string; fileUrl: string } | null>(null);

  useEffect(() => {
    void studentApi
      .listRbv()
      .then((res) => setRbvList(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat materi RBV'));
  }, [setError]);

  const handleOpenSessionMaterial = async (bahanId: string, fileUrl: string, judul: string) => {
    setError(null);
    try {
      await openStudentMaterialItem({
        bahanId,
        fileUrl,
        judul,
        onOpenVideo: setVideoModal,
        onRefresh: refreshClassData,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuka materi');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#18181B] text-white rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#DC171F] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm uppercase">
              Butuh Penjelasan atau Ringkasan Materi?
            </div>
            <p className="text-xs text-zinc-300">
              Diskusikan konsep kuliah dan latihan soal di ruang Tanya Asisten AI khusus kelas ini.
            </p>
          </div>
        </div>
        <Link
          to={`/elearning/kelas/${kelasId}/tanya-ai`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#18181B] font-mono text-[11px] font-bold uppercase hover:bg-zinc-200 shrink-0"
        >
          <Bot className="w-3.5 h-3.5 text-[#DC171F]" />
          Buka Tanya AI
        </Link>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#DC171F]" />
          <h2 className="font-display font-extrabold text-lg uppercase">
            Materi &amp; Sub-Modul per Sesi ({sesiList.length})
          </h2>
        </div>
        {sesiList.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada sesi perkuliahan pada kelas ini.</p>
        ) : (
          <div className="space-y-3">
            {sesiList.map((sesi) => {
              const accessedSet = new Set(sesi.student_progress?.accessed_material_ids ?? []);
              const gate = sesi.student_progress?.gate_status;
              const materialsLocked = gate ? !gate.materials_unlocked : false;
              return (
                <div
                  key={sesi.id}
                  className="p-4 rounded-xl bg-[#F7F5F0] border border-zinc-200 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-display font-bold text-sm text-[#18181B]">
                      {sesi.pertemuanKe === 0 ? 'Pendahuluan (Sesi 0)' : `Sesi ${sesi.pertemuanKe}`}{' '}
                      — {sesi.judul}
                    </div>
                    <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                      {(sesi.subModuls ?? []).length} Sub-Modul
                    </span>
                  </div>
                  <StudentSubModulList
                    sesi={sesi}
                    accessedSet={accessedSet}
                    materialsLocked={materialsLocked}
                    onOpenMaterial={handleOpenSessionMaterial}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <h2 className="font-display font-extrabold text-lg uppercase">
          Daftar Bahan Ajar Referensi ({rbvList.length})
        </h2>
        {rbvList.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada materi bahan ajar yang tersedia.</p>
        ) : (
          <div className="space-y-2">
            {rbvList.map((b) => (
              <div
                key={b.id}
                className="bg-[#F7F5F0] border border-zinc-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <FileText className="w-5 h-5 text-[#DC171F] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{b.judul}</div>
                    <div className="font-mono text-[11px] text-zinc-500 uppercase">
                      {formatBahanAjarType(b.tipe)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/elearning/kelas/${kelasId}/tanya-ai?bahanId=${b.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#18181B] text-white font-mono text-[11px] font-bold uppercase hover:bg-zinc-800"
                  >
                    <Bot className="w-3 h-3" />
                    Tanya AI
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      void openStudentMaterialItem({
                        bahanId: b.id,
                        fileUrl: b.fileUrl,
                        judul: b.judul,
                        onOpenVideo: setVideoModal,
                      }).catch((err) =>
                        setError(err instanceof Error ? err.message : 'Gagal membuka materi')
                      );
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-xs font-bold hover:bg-zinc-200 cursor-pointer"
                  >
                    Unduh
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {videoModal && (
        <VideoPlayerModal
          title={videoModal.title}
          fileUrl={videoModal.fileUrl}
          onClose={() => setVideoModal(null)}
        />
      )}
    </div>
  );
}
