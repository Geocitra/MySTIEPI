import { ClipboardList, MessageSquare, Plus, Timer } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { lecturerApi } from '../../lib/lecturerApi';
import type { DiscussionRoomItem, ExamItem, SesiKuliahItem, TugasItem } from '../../lib/studentApi';
import { LecturerCreateTugasModal } from './LecturerCreateTugasModal';
import { LecturerCreateExamModal } from './LecturerExamModals';

interface SessionActivitiesBlockProps {
  kelasId: string;
  sesi: SesiKuliahItem;
  sesiList: SesiKuliahItem[];
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function SessionActivitiesBlock({
  kelasId,
  sesi,
  sesiList,
  onError,
  onNotice,
}: SessionActivitiesBlockProps) {
  const [tugasList, setTugasList] = useState<TugasItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [rooms, setRooms] = useState<DiscussionRoomItem[]>([]);
  const [tugasModalOpen, setTugasModalOpen] = useState(false);
  const [quizModalOpen, setQuizModalOpen] = useState(false);

  const loadActivities = useCallback(async () => {
    try {
      const [tRes, eRes, dRes] = await Promise.all([
        lecturerApi.listTugasByKelas(kelasId),
        lecturerApi.listExamsByKelas(kelasId),
        lecturerApi.listDiscussionsByKelas(kelasId),
      ]);
      setTugasList(Array.isArray(tRes.data) ? tRes.data.filter((t) => t.sesiId === sesi.id) : []);
      setExams(Array.isArray(eRes.data) ? eRes.data.filter((ex) => ex.sesiId === sesi.id) : []);
      setRooms(Array.isArray(dRes.data) ? dRes.data : []);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat aktivitas sesi');
    }
  }, [kelasId, sesi.id, onError]);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[#DC171F]" />
            <h3 className="font-display font-extrabold text-base uppercase">
              Tugas Pertemuan {sesi.pertemuanKe} ({tugasList.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setTugasModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Tugas Sesi
          </button>
        </div>
        {tugasList.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Belum ada tugas pada pertemuan ini. Klik <strong>Tambah Tugas Sesi</strong> untuk membuat.
          </p>
        ) : (
          <div className="space-y-2">
            {tugasList.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-xl bg-[#F7F5F0] border border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-[#18181B]">{t.judul}</div>
                  <div className="font-mono text-[10px] text-zinc-500">
                    Tenggat: {new Date(t.deadlineAt).toLocaleString('id-ID')}
                  </div>
                </div>
                <Link
                  to={`/elearning/dosen/kelas/${kelasId}/tugas`}
                  className="px-3 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase text-[#18181B] hover:border-[#18181B]"
                >
                  Koreksi Pengumpulan →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-[#DC171F]" />
            <h3 className="font-display font-extrabold text-base uppercase">
              Quiz Pertemuan {sesi.pertemuanKe} ({exams.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setQuizModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Quiz Sesi
          </button>
        </div>
        {exams.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Belum ada quiz untuk pertemuan ini. Quiz otomatis menarik soal dari Bank Soal MK.
          </p>
        ) : (
          <div className="space-y-2">
            {exams.map((ex) => (
              <div
                key={ex.id}
                className="p-3 rounded-xl bg-[#F7F5F0] border border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-[#18181B]">
                    [{ex.jenis.toUpperCase()}] {ex.judul}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500">
                    Durasi {ex.durasiMenit} menit • Buka:{' '}
                    {new Date(ex.windowStart).toLocaleString('id-ID')}
                  </div>
                </div>
                <Link
                  to={`/elearning/dosen/kelas/${kelasId}/ujian`}
                  className="px-3 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase text-[#18181B] hover:border-[#18181B]"
                >
                  Lihat Hasil &amp; Koreksi →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#DC171F]" />
            <h3 className="font-display font-extrabold text-base uppercase">
              Forum Diskusi Kelas ({rooms.length} Topik)
            </h3>
          </div>
          <Link
            to={`/elearning/dosen/kelas/${kelasId}/diskusi`}
            className="px-3.5 py-1.5 rounded-full bg-[#F7F5F0] border border-zinc-300 font-mono text-[10px] font-bold uppercase text-[#18181B] hover:border-[#18181B]"
          >
            Buka Forum &amp; Nilai Partisipasi →
          </Link>
        </div>
        <p className="text-xs text-zinc-500">
          Pantau diskusi mahasiswa atau beri nilai keaktifan forum per sesi.
        </p>
      </div>

      <LecturerCreateTugasModal
        open={tugasModalOpen}
        kelasId={kelasId}
        sesiList={sesiList}
        defaultSesiId={sesi.id}
        onClose={() => setTugasModalOpen(false)}
        onError={onError}
        onNotice={onNotice}
        onCreated={loadActivities}
      />

      <LecturerCreateExamModal
        open={quizModalOpen}
        kelasId={kelasId}
        defaultSesiId={sesi.id}
        defaultJenis="quiz"
        onClose={() => setQuizModalOpen(false)}
        onError={onError}
        onNotice={onNotice}
        onCreated={async () => {
          await loadActivities();
        }}
      />
    </div>
  );
}
