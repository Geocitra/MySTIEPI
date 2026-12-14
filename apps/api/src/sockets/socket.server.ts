import type http from 'node:http';
import jwt from 'jsonwebtoken';
import { Server, type Socket } from 'socket.io';
import { SendChatMessageSchema, SendPrivateChatSchema, type UserRole } from '@mystiepi/shared';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../shared/errors/AppError.js';
import {
  buildPrivateRoomKey,
  canAccessDiscussion,
  postChatMessage,
  sendPrivateMessage,
} from '../modules/communication/communication.service.js';

interface SocketUser {
  id: string;
  role: UserRole;
  namaLengkap: string;
}

interface AccessPayload {
  sub: string;
  type: 'access';
}

export function extractBearerToken(raw?: string): string | null {
  if (!raw) return null;
  if (raw.startsWith('Bearer ')) return raw.slice(7).trim() || null;
  return raw.trim() || null;
}

export function initSocketServer(httpServer: http.Server): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // 1. Handshake JWT Authentication Middleware (Zero unauthenticated sockets)
  io.use(async (socket, next) => {
    try {
      const authToken = extractBearerToken(
        (socket.handshake.auth?.token as string | undefined) ??
          socket.handshake.headers.authorization
      );

      if (!authToken) {
        next(new Error('UNAUTHORIZED'));
        return;
      }

      const decoded = jwt.verify(authToken, env.JWT_ACCESS_SECRET) as AccessPayload;
      if (decoded.type !== 'access' || !decoded.sub) {
        next(new Error('UNAUTHORIZED'));
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
        select: { id: true, primaryRole: true, namaLengkap: true, isActive: true },
      });

      if (!user || !user.isActive) {
        next(new Error('UNAUTHORIZED'));
        return;
      }

      socket.data.user = {
        id: user.id,
        role: user.primaryRole as UserRole,
        namaLengkap: user.namaLengkap,
      } satisfies SocketUser;

      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as SocketUser;

    // Auto-join personal room for private messages
    socket.join(`user:${user.id}`);

    socket.on('join_discussion', async (discussionId: string, ack?: (res: unknown) => void) => {
      try {
        const allowed = await canAccessDiscussion(discussionId, user.id, user.role);
        if (!allowed) {
          ack?.({ success: false, error_code: 'FORBIDDEN' });
          return;
        }
        await socket.join(`discussion:${discussionId}`);
        ack?.({ success: true });
      } catch {
        ack?.({ success: false, error_code: 'INTERNAL_ERROR' });
      }
    });

    socket.on(
      'send_discussion_message',
      async (
        payload: { discussionId: string; message?: string; attachment_url?: string },
        ack?: (res: unknown) => void
      ) => {
        try {
          const parsed = SendChatMessageSchema.safeParse({
            message: payload?.message,
            attachment_url: payload?.attachment_url,
          });
          if (!parsed.success || !payload?.discussionId) {
            ack?.({ success: false, error_code: 'VALIDATION_ERROR' });
            return;
          }

          // senderId diambil eksklusif dari socket.data.user.id (anti-spoofing!)
          const saved = await postChatMessage(
            payload.discussionId,
            user.id,
            user.role,
            parsed.data
          );

          io.to(`discussion:${payload.discussionId}`).emit('receive_discussion_message', saved);
          ack?.({ success: true, data: saved });
        } catch (err) {
          ack?.({
            success: false,
            error_code: err instanceof AppError ? err.errorCode : 'FORBIDDEN',
            message: err instanceof Error ? err.message : undefined,
          });
        }
      }
    );

    socket.on(
      'send_private_message',
      async (
        payload: { recipient_id: string; message: string },
        ack?: (res: unknown) => void
      ) => {
        try {
          const parsed = SendPrivateChatSchema.safeParse(payload);
          if (!parsed.success) {
            ack?.({ success: false, error_code: 'VALIDATION_ERROR' });
            return;
          }

          const saved = await sendPrivateMessage(user.id, parsed.data);
          const roomKey = buildPrivateRoomKey(user.id, parsed.data.recipient_id);

          io.to(`user:${user.id}`)
            .to(`user:${parsed.data.recipient_id}`)
            .emit('receive_private_message', { ...saved, roomKey });
          ack?.({ success: true, data: saved });
        } catch {
          ack?.({ success: false, error_code: 'INTERNAL_ERROR' });
        }
      }
    );
  });

  return io;
}
