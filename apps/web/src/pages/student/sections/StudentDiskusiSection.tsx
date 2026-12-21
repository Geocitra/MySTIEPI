import { SendChatMessageSchema } from '@mystiepi/shared';
import { Lock, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDiscussionSocket } from '../../../hooks/useDiscussionSocket';
import {
  studentApi,
  type ChatMessageItem,
  type DiscussionRoomItem,
} from '../../../lib/studentApi';
import { validateWithSchema } from '../../../lib/validation';
import { formatRoleLabel } from '../../../lib/uiLabels';
import { useStudentClassContext } from '../StudentClassLayout';

export function StudentDiskusiSection() {
  const { kelasId, refreshClassData, setError } = useStudentClassContext();
  const [searchParams] = useSearchParams();
  const requestedDiscussionId = searchParams.get('discussionId');
  const [rooms, setRooms] = useState<DiscussionRoomItem[]>([]);
  const [activeRoomId, setActiveRoomId] = useState('');
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [chatText, setChatText] = useState('');
  const [sending, setSending] = useState(false);

  const { connected: socketConnected, sendViaSocket } = useDiscussionSocket(
    activeRoomId,
    (incoming) => {
      setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
    }
  );

  useEffect(() => {
    void studentApi
      .listDiscussionsByKelas(kelasId)
      .then((res) => {
        setRooms(res.data);
        setActiveRoomId((prev) => {
          if (requestedDiscussionId && res.data.some((r) => r.id === requestedDiscussionId)) {
            return requestedDiscussionId;
          }
          if (prev && res.data.some((r) => r.id === prev)) {
            return prev;
          }
          return res.data[0]?.id ?? '';
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat forum diskusi'));
  }, [kelasId, requestedDiscussionId, setError]);

  useEffect(() => {
    if (!activeRoomId) return;
    void studentApi
      .listMessages(activeRoomId)
      .then((res) => setMessages(res.data))
      .catch((err) => {
        setMessages([]);
        setError(err instanceof Error ? err.message : 'Gagal memuat pesan diskusi');
      });
  }, [activeRoomId]);

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRoomId) return;
    const parsed = validateWithSchema(SendChatMessageSchema, { message: chatText });
    if ('message' in parsed) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setSending(true);
    try {
      const sentRealTime = await sendViaSocket(parsed.data.message ?? '');
      if (!sentRealTime) {
        await studentApi.postMessage(activeRoomId, parsed.data);
        const mRes = await studentApi.listMessages(activeRoomId);
        setMessages(mRes.data);
      }
      setChatText('');
      void refreshClassData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pesan diskusi');
    } finally {
      setSending(false);
    }
  };

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? null;
  const isRoomLocked = Boolean(
    activeRoom?.lockAt && new Date(activeRoom.lockAt).getTime() < Date.now()
  );

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {rooms.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setActiveRoomId(r.id)}
              className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold cursor-pointer ${
                activeRoomId === r.id ? 'bg-[#18181B] text-white' : 'bg-[#F7F5F0]'
              }`}
            >
              {r.nama}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {activeRoom?.isGraded && (
            <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
              Dinilai Dosen
            </span>
          )}
          <span
            className={`font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
              socketConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'
            }`}
          >
            {socketConnected ? '● Real-time Aktif' : 'Koneksi Standar'}
          </span>
        </div>
      </div>
      {activeRoom?.lockAt && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            isRoomLocked
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isRoomLocked
              ? `Forum ini terkunci sejak ${new Date(activeRoom.lockAt).toLocaleString('id-ID')}.`
              : `Batas waktu balasan forum: ${new Date(activeRoom.lockAt).toLocaleString('id-ID')}.`}
          </span>
        </div>
      )}
      <div className="max-h-72 overflow-y-auto space-y-2 p-3 rounded-xl bg-[#F7F5F0]">
        {messages.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada pesan di forum ini.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="bg-white p-3 rounded-xl border border-zinc-200 text-xs">
              <div className="font-bold text-[#18181B]">
                {m.sender.namaLengkap}{' '}
                <span className="font-mono text-[10px] text-zinc-500">
                  ({formatRoleLabel(m.sender.primaryRole)})
                </span>
              </div>
              <p className="text-zinc-700 mt-1">{m.message}</p>
            </div>
          ))
        )}
      </div>
      {activeRoomId && !isRoomLocked && (
        <form onSubmit={handleSendChat} className="flex gap-2">
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Tulis pesan diskusi..."
            className="flex-1 px-4 py-2.5 rounded-full bg-[#F7F5F0] border border-zinc-300 text-xs"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> {sending ? 'Mengirim...' : 'Kirim'}
          </button>
        </form>
      )}
    </div>
  );
}
