import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import type { ReportStatus, VerificationStatus } from '../../generated/prisma/client.js';
import { destroyImages } from '../../lib/cloudinaryAdmin.js';

const person = {
  select: { id: true, name: true, email: true, isVerified: true, isSuspended: true },
} as const;

export async function stats() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [users, verified, matchesThisWeek, openReports, pendingVerifications, activeListings] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isVerified: true } }),
      prisma.match.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.report.count({ where: { status: 'OPEN' } }),
      prisma.verification.count({ where: { status: 'PENDING' } }),
      prisma.listing.count({ where: { status: 'ACTIVE' } }),
    ]);
  return {
    users,
    verifiedPercent: users ? Math.round((verified / users) * 100) : 0,
    matchesThisWeek,
    openReports,
    pendingVerifications,
    activeListings,
  };
}

/* ─────────────── Verifications ─────────────── */

export function listVerifications(status: VerificationStatus) {
  return prisma.verification.findMany({
    where: { status },
    orderBy: { createdAt: status === 'PENDING' ? 'asc' : 'desc' }, // oldest pending first (fair queue)
    take: 50,
    include: { user: person, reviewedBy: { select: { name: true } } },
  });
}

/**
 * Approve or reject an ID check. In ONE transaction:
 *  - record the decision and who made it (audit trail)
 *  - clear the document photo URL: we keep the outcome, not the ID
 *  - on approval, give the user their verified badge
 */
export async function reviewVerification(
  id: string,
  adminId: string,
  decision: 'APPROVED' | 'REJECTED',
  note?: string,
) {
  const v = await prisma.verification.findUnique({ where: { id } });
  if (!v) throw ApiError.notFound('Verification request not found');
  if (v.status !== 'PENDING') throw ApiError.conflict('This request was already reviewed');

  const [updated] = await prisma.$transaction([
    prisma.verification.update({
      where: { id },
      data: {
        status: decision,
        note: note ?? null,
        reviewedById: adminId,
        reviewedAt: new Date(),
        docPhotoUrl: null,
      },
      include: { user: person, reviewedBy: { select: { name: true } } },
    }),
    ...(decision === 'APPROVED'
      ? [prisma.user.update({ where: { id: v.userId }, data: { isVerified: true } })]
      : []),
  ]);
  destroyImages([v.docPhotoUrl]); // the ID photo itself is deleted too, not just our link to it
  return updated;
}

/* ─────────────── Reports ─────────────── */

export function listReports(status: ReportStatus) {
  return prisma.report.findMany({
    where: { status },
    orderBy: { createdAt: status === 'OPEN' ? 'asc' : 'desc' },
    take: 50,
    include: {
      reporter: { select: { id: true, name: true } },
      target: person,
      listing: { select: { id: true, title: true } },
      resolvedBy: { select: { name: true } },
    },
  });
}

/**
 * SUSPEND: the reported user can no longer log in, every session is ended,
 *          they disappear from Discover and Rooms. The report is RESOLVED.
 * DISMISS: reviewed, no action needed.
 */
export async function actOnReport(
  id: string,
  adminId: string,
  action: 'SUSPEND' | 'DISMISS',
  note?: string,
) {
  const report = await prisma.report.findUnique({ where: { id } });
  if (!report) throw ApiError.notFound('Report not found');
  if (report.status !== 'OPEN') throw ApiError.conflict('This report was already handled');
  if (action === 'SUSPEND' && report.targetUserId === adminId) {
    throw ApiError.badRequest("You can't suspend yourself");
  }

  const resolved = {
    status: action === 'SUSPEND' ? ('RESOLVED' as const) : ('DISMISSED' as const),
    resolution: note ?? (action === 'SUSPEND' ? 'User suspended' : 'No action needed'),
    resolvedById: adminId,
    resolvedAt: new Date(),
  };

  await prisma.$transaction(async (tx) => {
    await tx.report.update({ where: { id }, data: resolved });
    if (action === 'SUSPEND') {
      await tx.user.update({ where: { id: report.targetUserId }, data: { isSuspended: true } });
      await tx.refreshToken.updateMany({
        where: { userId: report.targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      // Any other open reports about the same person are covered by this decision
      await tx.report.updateMany({
        where: { targetUserId: report.targetUserId, status: 'OPEN' },
        data: resolved,
      });
    }
  });
  return prisma.report.findUniqueOrThrow({ where: { id } });
}

export async function setSuspended(userId: string, adminId: string, isSuspended: boolean) {
  if (userId === adminId) throw ApiError.badRequest("You can't change your own suspension");
  const user = await prisma.user
    .update({ where: { id: userId }, data: { isSuspended }, select: person.select })
    .catch(() => {
      throw ApiError.notFound('User not found');
    });
  return user;
}
