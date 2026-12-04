import { z } from 'zod';

export const DISCUSSION_TYPES = ['grup_kelas', 'forum_sesi'] as const;
export type DiscussionType = (typeof DISCUSSION_TYPES)[number];

export const LIVE_SESSION_STATUSES = ['scheduled', 'live', 'ended', 'cancelled'] as const;
export type LiveSessionStatus = (typeof LIVE_SESSION_STATUSES)[number];

export const CreateDiscussionSchema = z.object({
  nama: z.string().trim().min(3).max(120),
  tipe: z.enum(DISCUSSION_TYPES).default('grup_kelas'),
  sesi_id: z.string().uuid().optional(),
});

export const SendChatMessageSchema = z
  .object({
    message: z.string().trim().max(4000).optional(),
    attachment_url: z.string().trim().max(500).optional(),
  })
  .refine(
    (d) => (d.message && d.message.length > 0) || (d.attachment_url && d.attachment_url.length > 0),
    {
      message: 'Pesan teks atau lampiran tidak boleh kosong',
      path: ['message'],
    }
  );

export const SendPrivateChatSchema = z.object({
  recipient_id: z.string().uuid(),
  message: z.string().trim().min(1).max(4000),
});

export const CreateLiveSessionSchema = z.object({
  sesi_id: z.string().uuid().optional(),
  judul: z.string().trim().min(3).max(160),
  scheduled_at: z.coerce.date(),
});

export const EndLiveSessionSchema = z.object({
  recording_url: z.string().trim().max(500).optional(),
});

export const AiStudyQuerySchema = z.object({
  kelas_id: z.string().uuid(),
  bahan_ajar_id: z.string().uuid().optional(),
  prompt: z.string().trim().min(3).max(2000),
});

export type CreateDiscussionInput = z.infer<typeof CreateDiscussionSchema>;
export type SendChatMessageInput = z.infer<typeof SendChatMessageSchema>;
export type SendPrivateChatInput = z.infer<typeof SendPrivateChatSchema>;
export type CreateLiveSessionInput = z.infer<typeof CreateLiveSessionSchema>;
export type EndLiveSessionInput = z.infer<typeof EndLiveSessionSchema>;
export type AiStudyQueryInput = z.infer<typeof AiStudyQuerySchema>;
