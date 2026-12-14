import { z } from 'zod';

export const DISCUSSION_TYPES = ['grup_kelas', 'forum_sesi'] as const;
export type DiscussionType = (typeof DISCUSSION_TYPES)[number];

export const LIVE_SESSION_STATUSES = ['scheduled', 'live', 'ended', 'cancelled'] as const;
export type LiveSessionStatus = (typeof LIVE_SESSION_STATUSES)[number];

export const CreateDiscussionSchema = z.object({
  nama: z.string().trim().min(3).max(120),
  tipe: z.enum(DISCUSSION_TYPES).default('grup_kelas'),
  sesi_id: z.string().uuid().optional(),
  lock_at: z.coerce.date().optional(),
  is_graded: z.boolean().default(false),
});

export const UpdateDiscussionSchema = z.object({
  nama: z.string().trim().min(3).max(120).optional(),
  lock_at: z.coerce.date().nullable().optional(),
  is_graded: z.boolean().optional(),
});

export const ScoreForumParticipantSchema = z.object({
  enrollment_id: z.string().uuid(),
  nilai: z.coerce.number().min(0).max(100),
  feedback_dosen: z.string().trim().max(1000).optional(),
});

export const BatchScoreForumSchema = z.object({
  scores: z.array(ScoreForumParticipantSchema).min(1, 'Minimal 1 nilai peserta wajib diisi').max(500),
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
  external_join_url: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z
      .string()
      .trim()
      .url('URL meeting eksternal harus berupa tautan URL yang valid')
      .max(500)
      .optional()
  ),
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
export type UpdateDiscussionInput = z.infer<typeof UpdateDiscussionSchema>;
export type ScoreForumParticipantInput = z.infer<typeof ScoreForumParticipantSchema>;
export type BatchScoreForumInput = z.infer<typeof BatchScoreForumSchema>;
export type SendChatMessageInput = z.infer<typeof SendChatMessageSchema>;
export type SendPrivateChatInput = z.infer<typeof SendPrivateChatSchema>;
export type CreateLiveSessionInput = z.infer<typeof CreateLiveSessionSchema>;
export type EndLiveSessionInput = z.infer<typeof EndLiveSessionSchema>;
export type AiStudyQueryInput = z.infer<typeof AiStudyQuerySchema>;
