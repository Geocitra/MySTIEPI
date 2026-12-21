import {
  CreateAnnouncementSchema,
  CreateDiscussionSchema,
  SendChatMessageSchema,
} from '@mystiepi/shared';
import { Bell, MessageSquare, PlusCircle, Send, Star } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useDiscussionSocket } from '../../hooks/useDiscussionSocket';
import { lecturerApi, type TutorFeedbackLecturerSummary } from '../../lib/lecturerApi';
import type {
  AnnouncementItem,
  ChatMessageItem,
  DiscussionRoomItem,
} from '../../lib/studentApi';
import { validateWithSchema } from '../../lib/validation';
import { LecturerForumGradingPanel } from './LecturerForumGradingPanel';

interface LecturerDiscussionTabProps {
  kelasId: string;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function LecturerDiscussionTab({
  kelasId,
  onError,
  onNotice,
}: LecturerDiscussionTabProps) {
  const [rooms, setRooms] = useState<DiscussionRoomItem[]>([]);
  const [activeRoomId, setActiveRoomId] = useState('');
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [tutorFeedback, setTutorFeedback] = useState<TutorFeedbackLecturerSummary | null>(null);

  const [newRoomName, setNewRoomName] = useState('');
  const [chatText, setChatText] = useState('');
  const [annJudul, setAnnJudul] = useState('');
  const [annKonten, setAnnKonten] = useState('');

  const { connected: socketConnected, sendViaSocket } = useDiscussionSocket(
    activeRoomId,
    (incoming) => {
      setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
    }
  );

  const [busyAction, setBusyAction] = useState<'room' | 'chat' | 'announcement' | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [dRes, aRes, fbRes] = await Promise.all([
        lecturerApi.listDiscussionsByKelas(kelasId),
        lecturerApi.listAnnouncements(kelasId),
        lecturerApi.getTutorFeedbackSummary(kelasId).catch((err) => {
          onError(err instanceof Error ? err.message : 'Gagal memuat ringkasan umpan balik tutor');
          return null;
        }),
      ]);
      setRooms(dRes.data);
      setAnnouncements(aRes.data);
      if (fbRes) setTutorFeedback(fbRes.data);
      if (dRes.data.length > 0 && !activeRoomId) {
        setActiveRoomId(dRes.data[0].id);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat forum diskusi & pengumuman');
    }
  }, [kelasId, activeRoomId, onError]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!activeRoomId) return;
    void lecturerApi
      .listMessages(activeRoomId)
      .then((res) => setMessages(res.data))
      .catch((err) => {
        setMessages([]);
        onError(err instanceof Error ? err.message : 'Gagal memuat pesan diskusi');
      });
  }, [activeRoomId, onError]);

  const handleCreateRoom = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateDiscussionSchema, {
      nama: newRoomName,
      tipe: 'grup_kelas',
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    setBusyAction('room');
    try {
      const res = await lecturerApi.createDiscussion(kelasId, parsed.data);
      setNewRoomName('');
      setActiveRoomId(res.data.id);
      onNotice('Ruang diskusi baru dibuat.');
      await loadData();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membuat ruang diskusi');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRoomId) return;
    const parsed = validateWithSchema(SendChatMessageSchema, { message: chatText });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    setBusyAction('chat');
    try {
      const sentRealTime = await sendViaSocket(parsed.data.message ?? '');
      if (!sentRealTime) {
        await lecturerApi.postMessage(activeRoomId, parsed.data);
        const mRes = await lecturerApi.listMessages(activeRoomId);
        setMessages(mRes.data);
      }
      setChatText('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengirim pesan diskusi');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateWithSchema(CreateAnnouncementSchema, {
      judul: annJudul,
      konten: annKonten,
      target_role: 'mahasiswa',
      kelas_id: kelasId,
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }
    onError(null);
    onNotice(null);
    setBusyAction('announcement');
    try {
      await lecturerApi.createAnnouncement(parsed.data);
      setAnnJudul('');
      setAnnKonten('');
      onNotice('Pengumuman kelas dipublikasikan ke mahasiswa.');
      await loadData();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mempublikasikan pengumuman');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Real-time Forum Diskusi */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#DC171F]" />
            <h2 className="font-display font-extrabold text-lg uppercase">Forum Diskusi Kelas</h2>
          </div>
          <span
            className={`font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
              socketConnected
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-zinc-100 text-zinc-500'
            }`}
          >
            {socketConnected ? '● Real-time Aktif' : 'Koneksi Standar'}
          </span>
        </div>

        <form onSubmit={handleCreateRoom} className="flex gap-2">
          <input
            type="text"
            required
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            placeholder="Buat topik ruang diskusi baru..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <button
            type="submit"
            disabled={busyAction === 'room'}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            <PlusCircle className="w-3.5 h-3.5" /> {busyAction === 'room' ? 'Membuat...' : 'Buat Topik'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {rooms.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setActiveRoomId(r.id)}
              className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold cursor-pointer ${
                activeRoomId === r.id ? 'bg-[#DC171F] text-white' : 'bg-[#F7F5F0] text-zinc-700'
              }`}
            >
              {r.nama}
            </button>
          ))}
        </div>

        <div className="max-h-72 overflow-y-auto space-y-2 p-3 rounded-xl bg-[#F7F5F0]">
          {messages.length === 0 ? (
            <p className="text-xs text-zinc-500">Belum ada pesan di forum ini.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="bg-white p-3 rounded-xl border border-zinc-200 text-xs">
                <div className="font-bold text-[#18181B]">
                  {m.sender.namaLengkap}{' '}
                  <span className="font-mono text-[10px] text-zinc-500">
                    ({m.sender.primaryRole})
                  </span>
                </div>
                <p className="text-zinc-700 mt-1">{m.message}</p>
              </div>
            ))
          )}
        </div>

        {activeRoomId && (
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Balas diskusi mahasiswa..."
              className="flex-1 px-4 py-2.5 rounded-full bg-[#F7F5F0] border border-zinc-300 text-xs"
            />
            <button
              type="submit"
              disabled={busyAction === 'chat'}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> {busyAction === 'chat' ? 'Mengirim...' : 'Kirim'}
            </button>
          </form>
        )}
      </div>

      {/* Pengumuman Kelas */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-600" />
          <h2 className="font-display font-extrabold text-lg uppercase">Pengumuman Kelas</h2>
        </div>

        <form onSubmit={handleCreateAnnouncement} className="space-y-3">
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
            rows={3}
            value={annKonten}
            onChange={(e) => setAnnKonten(e.target.value)}
            placeholder="Isi pengumuman untuk mahasiswa kelas ini (min. 10 karakter)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <button
            type="submit"
            disabled={busyAction === 'announcement'}
            className="w-full py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
          >
            {busyAction === 'announcement' ? 'Mempublikasikan...' : 'Publikasikan Pengumuman'}
          </button>
        </form>

        <div className="space-y-2 max-h-60 overflow-y-auto pt-2 border-t border-zinc-200">
          {announcements.length === 0 ? (
            <p className="text-xs text-zinc-500">Belum ada pengumuman pada kelas ini.</p>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-[#F7F5F0] text-xs space-y-1">
                <div className="font-bold text-[#18181B]">{a.judul}</div>
                <p className="text-zinc-600">{a.konten}</p>
              </div>
            ))
          )}
        </div>

        {tutorFeedback && tutorFeedback.total_respondents > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-amber-900">
              <Star className="w-3.5 h-3.5" /> Rekap Evaluasi Tutor Anonim ({tutorFeedback.total_respondents} responden)
            </div>
            <div className="font-mono text-[11px] text-amber-900">
              Materi: {tutorFeedback.avg_penguasaan}/5 • Respon: {tutorFeedback.avg_respon}/5 • Keaktifan: {tutorFeedback.avg_keaktifan}/5
            </div>
            {tutorFeedback.comments && tutorFeedback.comments.length > 0 && (
              <ul className="pt-1.5 border-t border-amber-200 space-y-1 text-[11px] text-amber-950 list-disc pl-4">
                {tutorFeedback.comments.map((cmt, idx) => (
                  <li key={idx}>{cmt}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {activeRoomId && (
        <div className="lg:col-span-12">
          <LecturerForumGradingPanel
            kelasId={kelasId}
            discussionId={activeRoomId}
            onUpdated={loadData}
            onError={onError}
            onNotice={onNotice}
          />
        </div>
      )}
    </div>
  );
}
