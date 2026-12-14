import crypto from 'node:crypto';
import {
  ERROR_CODES,
  type CreateTicketInput,
  type RespondTicketInput,
  type TicketStatus,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function createTicket(
  input: CreateTicketInput,
  actorUserId?: string | null,
  ip?: string
) {
  const prefix = input.kategori.startsWith('PPID') ? 'PPID' : 'TKT';
  const ticketNumber = `${prefix}-${new Date().getFullYear()}-${crypto
    .randomUUID()
    .slice(0, 6)
    .toUpperCase()}`;

  const ticket = await prisma.publicTicket.create({
    data: {
      ticketNumber,
      kategori: input.kategori,
      userId: input.is_anonymous ? null : (actorUserId ?? null),
      isAnonymous: input.is_anonymous,
      pemohonNama: input.is_anonymous ? null : (input.pemohon_nama ?? null),
      pemohonEmail: input.is_anonymous ? null : (input.pemohon_email ?? null),
      subjek: input.subjek,
      deskripsi: input.deskripsi,
      lampiranUrl: input.lampiran_url ?? null,
      status: 'open',
    },
  });

  await recordActivityLog({
    userId: input.is_anonymous ? null : (actorUserId ?? null),
    action: 'TICKET_CREATED',
    entityType: 'public_tickets',
    entityId: ticket.id,
    metadata: { ticketNumber, kategori: ticket.kategori, isAnonymous: ticket.isAnonymous },
    ipAddress: ip,
  });

  return ticket;
}

export async function trackTicketPublic(ticketNumber: string) {
  const ticket = await prisma.publicTicket.findUnique({
    where: { ticketNumber },
    select: {
      id: true,
      ticketNumber: true,
      kategori: true,
      isAnonymous: true,
      subjek: true,
      deskripsi: true,
      status: true,
      responseText: true,
      respondedAt: true,
      createdAt: true,
    },
  });

  if (!ticket) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Nomor tiket tidak ditemukan');
  }

  return ticket;
}

export async function listTicketsForAdmin() {
  return prisma.publicTicket.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

export async function respondToTicket(
  ticketId: string,
  input: RespondTicketInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.publicTicket.findUnique({ where: { id: ticketId } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tiket tidak ditemukan');
  }

  if (existing.status === 'closed') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Tiket yang sudah closed tidak dapat diubah lagi'
    );
  }

  const nextStatus = input.status as TicketStatus;
  const updated = await prisma.publicTicket.update({
    where: { id: ticketId },
    data: {
      status: nextStatus,
      responseText: input.response_text ?? existing.responseText,
      handledById: actorUserId,
      ...(nextStatus === 'responded' || nextStatus === 'closed'
        ? { respondedAt: new Date() }
        : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TICKET_RESPONDED',
    entityType: 'public_tickets',
    entityId: updated.id,
    metadata: { status: updated.status },
    ipAddress: ip,
  });

  return updated;
}

export async function listMyTickets(actorUserId: string) {
  return prisma.publicTicket.findMany({
    where: { userId: actorUserId },
    orderBy: { createdAt: 'desc' },
  });
}
