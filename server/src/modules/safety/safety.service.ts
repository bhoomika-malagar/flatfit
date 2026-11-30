import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { emitToUsers } from '../../realtime/io.js';
import type { DocType, ReportReason } from '../../generated/prisma/client.js';

/* ─────────────── Blocks ─────────────── */

/**
 * The ids of everyone I must never see: people I blocked AND people who blocked me.
 * Blocking is two-way in effect, even though it's stored one way.
 */
export async function hiddenUserIds(userId: string) {
  const rows = await prisma.block.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    select: { blockerId: true, blockedId: true },
  });
  return rows.map((r) => (r.blockerId === userId ? r.blockedId : r.blockerId));
}

export async function isBlockedEitherWay(a: string, b: string) {
  const row = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: a, blockedId: b },
        { blockerId: b, blockedId: a },
      ],
    },
  });
  return !!row;
}

/**
 * Block someone: record it, and remove any match between you
 * (which deletes the chat and meet-ups through the cascade).
 * Idempotent: blocking twice is fine.
 */
export async function block(blockerId: string, blockedId: string) {
  if (blockerId === blockedId) throw ApiError.badRequest("You can't block yourself");
  const target = await prisma.user.findUnique({ where: { id: blockedId }, select: { id: true } });
  if (!target) throw ApiError.notFound('User not found');

  const [userAId, userBId] =
    blockerId < blockedId ? [blockerId, blockedId] : [blockedId, blockerId];
  const removed = await prisma.$transaction(async (tx) => {
    await tx.block.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      create: { blockerId, blockedId },
      update: {},
    });
    const match = await tx.match.findUnique({ where: { userAId_userBId: { userAId, userBId } } });
    if (match) await tx.match.delete({ where: { id: match.id } });
    return match;
  });
  if (removed) emitToUsers([blockerId, blockedId], 'match:removed', { matchId: removed.id });
}

export async function unblock(blockerId: string, blockedId: string) {
  await prisma.block.deleteMany({ where: { blockerId, blockedId } });
}

export async function listBlocked(blockerId: string) {
  const rows = await prisma.block.findMany({
    where: { blockerId },
    orderBy: { createdAt: 'desc' },
    include: {
      blocked: { select: { id: true, name: true, profile: { select: { photoUrl: true } } } },
    },
  });
  return rows.map((r) => ({
    userId: r.blocked.id,
    name: r.blocked.name,
    photoUrl: r.blocked.profile?.photoUrl ?? null,
    blockedAt: r.createdAt,
  }));
}

/* ─────────────── Reports ─────────────── */

export async function createReport(
  reporterId: string,
  input: { targetUserId: string; listingId?: string; reason: ReportReason; details: string },
) {
  if (reporterId === input.targetUserId) throw ApiError.badRequest("You can't report yourself");
  const [target, reporter] = await Promise.all([
    prisma.user.findUnique({ where: { id: input.targetUserId } }),
    prisma.user.findUnique({ where: { id: reporterId }, select: { isDemo: true } }),
  ]);
  if (!target || target.isDemo !== reporter?.isDemo) throw ApiError.notFound('User not found');

  // One open report per person is enough; stops someone spamming the queue
  const open = await prisma.report.findFirst({
    where: { reporterId, targetUserId: input.targetUserId, status: 'OPEN' },
  });
  if (open)
    throw ApiError.conflict("You've already reported this person. Our team is reviewing it.");

  return prisma.report.create({ data: { reporterId, ...input } });
}

/* ─────────────── Verification (user side) ─────────────── */

export async function myVerification(userId: string) {
  return prisma.verification.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      docType: true,
      status: true,
      note: true,
      createdAt: true,
      reviewedAt: true,
    },
  });
}

export async function requestVerification(userId: string, docType: DocType, docPhotoUrl: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.isVerified) throw ApiError.conflict("You're already verified");
  const pending = await prisma.verification.findFirst({ where: { userId, status: 'PENDING' } });
  if (pending) throw ApiError.conflict('Your ID is already being reviewed');

  const v = await prisma.verification.create({ data: { userId, docType, docPhotoUrl } });
  return {
    id: v.id,
    docType: v.docType,
    status: v.status,
    note: v.note,
    createdAt: v.createdAt,
    reviewedAt: v.reviewedAt,
  };
}
