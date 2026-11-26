import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { emitToUsers } from '../../realtime/io.js';
import type { MeetupRequest, Message } from '../../generated/prisma/client.js';

/**
 * Every chat action starts here: the match must exist AND you must be one of its two people.
 * Returns both ids so we know who to notify.
 */
export async function requireParticipant(matchId: string, userId: string) {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) throw ApiError.notFound('This chat no longer exists');
  if (match.userAId !== userId && match.userBId !== userId) throw ApiError.forbidden();
  const otherId = match.userAId === userId ? match.userBId : match.userAId;
  return { match, otherId, both: [match.userAId, match.userBId] };
}

/** Deleted messages keep their place in the chat, but the text is never sent again. */
export function toPublicMessage(m: Message) {
  return { ...m, body: m.deletedAt ? '' : m.body };
}

/**
 * CURSOR pagination: "give me 30 messages older than <before>".
 * Unlike page numbers, a cursor doesn't shift when new messages arrive,
 * so you never see duplicates or skip messages while scrolling up.
 */
export async function listMessages(matchId: string, userId: string, before?: Date, limit = 30) {
  await requireParticipant(matchId, userId);
  const rows = await prisma.message.findMany({
    where: { matchId, ...(before && { createdAt: { lt: before } }) },
    orderBy: { createdAt: 'desc' }, // newest first, so `take` gets the latest ones…
    take: limit + 1, // …and one extra tells us whether there are more
  });
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).reverse(); // …then oldest → newest for display
  return {
    messages: page.map(toPublicMessage),
    nextCursor: hasMore ? page[0]!.createdAt.toISOString() : null,
  };
}

export async function sendMessage(matchId: string, senderId: string, body: string) {
  const { both } = await requireParticipant(matchId, senderId);
  const message = await prisma.message.create({ data: { matchId, senderId, body } });
  const payload = { matchId, message: toPublicMessage(message) };
  emitToUsers(both, 'message:new', payload); // saved first, then pushed
  return payload.message;
}

/** Soft delete: only the sender can, and only their own message. */
export async function deleteMessage(messageId: string, userId: string) {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) throw ApiError.notFound('Message not found');
  if (message.senderId !== userId)
    throw ApiError.forbidden('You can only delete your own messages');
  const { both } = await requireParticipant(message.matchId, userId);
  const updated = await prisma.message.update({
    where: { id: messageId },
    data: { deletedAt: new Date() },
  });
  emitToUsers(both, 'message:deleted', { matchId: message.matchId, messageId });
  return toPublicMessage(updated);
}

/** Read receipts: mark everything the OTHER person sent as read. */
export async function markRead(matchId: string, userId: string) {
  const { otherId } = await requireParticipant(matchId, userId);
  const readAt = new Date();
  const { count } = await prisma.message.updateMany({
    where: { matchId, senderId: otherId, readAt: null },
    data: { readAt },
  });
  if (count > 0) emitToUsers([otherId], 'messages:read', { matchId, readAt });
  return { count };
}

/** For the chat list: the last message and how many unread, per match. */
export async function chatSummaries(userId: string, matchIds: string[]) {
  const [lastMessages, unread] = await Promise.all([
    // DISTINCT ON: one row per match, the newest
    prisma.message.findMany({
      where: { matchId: { in: matchIds } },
      orderBy: [{ matchId: 'asc' }, { createdAt: 'desc' }],
      distinct: ['matchId'],
    }),
    prisma.message.groupBy({
      by: ['matchId'],
      where: {
        matchId: { in: matchIds },
        senderId: { not: userId },
        readAt: null,
        deletedAt: null,
      },
      _count: { _all: true },
    }),
  ]);
  return new Map(
    matchIds.map((id) => {
      const last = lastMessages.find((m) => m.matchId === id);
      return [
        id,
        {
          lastMessage: last ? toPublicMessage(last) : null,
          unread: unread.find((u) => u.matchId === id)?._count._all ?? 0,
        },
      ] as const;
    }),
  );
}

/* ─────────────── Meet-ups ─────────────── */

export async function listMeetups(matchId: string, userId: string) {
  await requireParticipant(matchId, userId);
  return prisma.meetupRequest.findMany({ where: { matchId }, orderBy: { createdAt: 'asc' } });
}

export async function proposeMeetup(
  matchId: string,
  userId: string,
  place: string,
  startsAt: Date,
) {
  const { both } = await requireParticipant(matchId, userId);
  if (startsAt.getTime() < Date.now()) throw ApiError.badRequest('Pick a time in the future');
  const meetup = await prisma.meetupRequest.create({
    data: { matchId, proposedById: userId, place, startsAt },
  });
  emitToUsers(both, 'meetup:updated', { matchId, meetup });
  return meetup;
}

/**
 * Who can do what:
 *  - the OTHER person accepts or declines a pending request
 *  - the person who proposed it can cancel it
 */
export async function respondToMeetup(
  meetupId: string,
  userId: string,
  status: Exclude<MeetupRequest['status'], 'PENDING'>,
) {
  const meetup = await prisma.meetupRequest.findUnique({ where: { id: meetupId } });
  if (!meetup) throw ApiError.notFound('Meet-up not found');
  const { both } = await requireParticipant(meetup.matchId, userId);

  const isProposer = meetup.proposedById === userId;
  if (status === 'CANCELLED' ? !isProposer : isProposer) {
    throw ApiError.forbidden(
      status === 'CANCELLED'
        ? 'Only the person who proposed it can cancel'
        : "You can't answer your own request",
    );
  }
  if (meetup.status !== 'PENDING' && status !== 'CANCELLED') {
    throw ApiError.conflict('This meet-up was already answered');
  }

  const updated = await prisma.meetupRequest.update({ where: { id: meetupId }, data: { status } });
  emitToUsers(both, 'meetup:updated', { matchId: meetup.matchId, meetup: updated });
  return updated;
}
