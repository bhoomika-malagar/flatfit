import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { Prisma, type Profile } from '../../generated/prisma/client.js';
import { toPublicProfile } from '../profiles/profiles.service.js';
import { computeScore, type ScoreLine } from './score.js';
import { emitToUsers } from '../../realtime/io.js';
import { chatSummaries } from '../chat/chat.service.js';
import { hiddenUserIds, isBlockedEitherWay } from '../safety/safety.service.js';

const DAY = 24 * 60 * 60 * 1000;
const MOVE_IN_WINDOW_DAYS = 60;
const withUser = {
  user: { select: { name: true, isVerified: true, intent: true, lastActiveAt: true } },
} as const;
const ACTIVE_WITHIN_DAYS = 60;

async function requireMyProfile(userId: string) {
  const me = await prisma.profile.findUnique({ where: { userId } });
  if (!me) throw new ApiError(400, 'PROFILE_REQUIRED', 'Take the lifestyle quiz to see matches');
  return me;
}

/**
 * STEP 1 — HARD FILTERS, done in SQL (Prisma `where`).
 * Anyone failing these could never live with you, so we don't even score them:
 * same city, overlapping budgets, both gender preferences respected,
 * move-in dates within 60 days, no smoking/pet dealbreakers, not already swiped.
 */
/**
 * Stay plans that can live together. Plans one step apart are fine
 * (6–12 months with 1–2 years); two or more steps apart is a real clash
 * (a 3-month stay leaves the other person hunting again, or stuck with the lease).
 * "Not sure yet" fits everyone.
 */
/** Whether this is one of the shared demo accounts (kept apart from real people). */
export async function isDemoUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isDemo: true } });
  return user?.isDemo ?? false;
}

const STAY_ORDER = ['SHORT', 'MEDIUM', 'LONG', 'VERY_LONG'] as const;
export function compatibleStays(mine: Profile['stayLength']): Profile['stayLength'][] {
  if (mine === 'FLEXIBLE') return [...STAY_ORDER, 'FLEXIBLE'];
  const i = STAY_ORDER.indexOf(mine);
  return [...STAY_ORDER.filter((_, j) => Math.abs(i - j) <= 1), 'FLEXIBLE'];
}

function hardFilters(
  me: Profile,
  hidden: string[],
  verifiedOnly: boolean,
  isDemo: boolean,
): Prisma.ProfileWhereInput {
  const and: Prisma.ProfileWhereInput[] = [
    { userId: { notIn: [me.userId, ...hidden] } }, // never me, never anyone blocked either way
    {
      user: {
        isSuspended: false,
        emailVerified: true,
        isDemo, // demo people only see demo people; real people only see real people
        // People who haven't opened FlatFit in 2 months have probably found a place
        lastActiveAt: { gte: new Date(Date.now() - ACTIVE_WITHIN_DAYS * DAY) },
        ...(verifiedOnly && { isVerified: true }),
      },
    },
    { city: { equals: me.city, mode: 'insensitive' } },
    // Ranges [a1,a2] and [b1,b2] overlap when a1 <= b2 AND a2 >= b1
    { budgetMin: { lte: me.budgetMax } },
    { budgetMax: { gte: me.budgetMin } },
    {
      moveInDate: {
        gte: new Date(me.moveInDate.getTime() - MOVE_IN_WINDOW_DAYS * DAY),
        lte: new Date(me.moveInDate.getTime() + MOVE_IN_WINDOW_DAYS * DAY),
      },
    },
    { stayLength: { in: compatibleStays(me.stayLength) } },
    // Their preference must accept me…
    { OR: [{ genderPreference: 'ANY' }, { gender: me.gender }] },
    // …and haven't been swiped by me yet
    { user: { swipesReceived: { none: { fromUserId: me.userId } } } },
  ];
  // …and my preference must accept them
  if (me.genderPreference === 'SAME') and.push({ gender: me.gender });
  // Dealbreakers
  if (me.smoking === 'NEVER') and.push({ smoking: { not: 'ANYWHERE' } });
  if (me.smoking === 'ANYWHERE') and.push({ smoking: { not: 'NEVER' } });
  if (me.pets === 'ALLERGIC') and.push({ pets: { not: 'HAVE' } });
  if (me.pets === 'HAVE') and.push({ pets: { not: 'ALLERGIC' } });
  return { AND: and };
}

/**
 * STEP 2 — SOFT SCORE, done in TypeScript.
 * Score everyone who passed the filters, then sort best-first.
 */
export async function getCandidates(userId: string, limit = 20, verifiedOnly = false) {
  const me = await requireMyProfile(userId);
  const pool = await prisma.profile.findMany({
    where: hardFilters(me, await hiddenUserIds(userId), verifiedOnly, await isDemoUser(userId)),
    include: withUser,
    take: 200, // cap the work per request; plenty for one city
  });

  return (
    pool
      .map((p) => ({ profile: toPublicProfile(p), ...computeScore(me, p) }))
      // Best fit first; between equal scores, the more recently active person first
      .sort(
        (a, b) =>
          b.score - a.score || b.profile.lastActiveAt.getTime() - a.profile.lastActiveAt.getTime(),
      )
      .slice(0, limit)
  );
}

/**
 * "Liked you": people who liked me that I haven't liked or passed yet.
 * Like Instagram's message requests, but nobody can message until it's mutual.
 * Newest first, each with the same explainable score as Discover.
 */
export async function getLikedMe(userId: string) {
  const me = await requireMyProfile(userId);
  const [hidden, isDemo, mySwipes] = await Promise.all([
    hiddenUserIds(userId),
    isDemoUser(userId),
    prisma.swipe.findMany({ where: { fromUserId: userId }, select: { toUserId: true } }),
  ]);
  const likes = await prisma.swipe.findMany({
    where: {
      toUserId: userId,
      action: 'LIKE',
      fromUserId: { notIn: [...hidden, ...mySwipes.map((s) => s.toUserId)] },
      from: { isSuspended: false, emailVerified: true, isDemo },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { fromUserId: true, createdAt: true },
  });
  const profiles = await prisma.profile.findMany({
    where: { userId: { in: likes.map((l) => l.fromUserId) } },
    include: withUser,
  });
  const byId = new Map(profiles.map((p) => [p.userId, p]));
  return likes.flatMap((l) => {
    const p = byId.get(l.fromUserId);
    return p ? [{ profile: toPublicProfile(p), likedAt: l.createdAt, ...computeScore(me, p) }] : [];
  });
}

/** Order a pair so (A, B) and (B, A) are stored the same way. */
const orderPair = (x: string, y: string) => (x < y ? [x, y] : [y, x]) as [string, string];

/**
 * Like or pass on someone. If they already liked you, it's a match.
 *
 * Race condition handled: if both people like each other at the same instant,
 * each request inserts its swipe FIRST and only then checks for the other's like.
 * At least one request will see both likes; if both do, the unique (userAId, userBId)
 * constraint stops a duplicate match and we just return the existing one.
 */
export async function swipe(fromUserId: string, toUserId: string, action: 'LIKE' | 'PASS') {
  if (fromUserId === toUserId) throw ApiError.badRequest("You can't swipe on yourself");
  const me = await requireMyProfile(fromUserId);
  const them = await prisma.profile.findUnique({ where: { userId: toUserId }, include: withUser });
  if (!them) throw ApiError.notFound('That person is no longer on FlatFit');
  if ((await isDemoUser(fromUserId)) !== (await isDemoUser(toUserId))) {
    throw ApiError.notFound('That person is no longer on FlatFit');
  }
  if (await isBlockedEitherWay(fromUserId, toUserId)) throw ApiError.forbidden();

  try {
    await prisma.swipe.create({ data: { fromUserId, toUserId, action } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw ApiError.conflict('You already decided on this person');
    }
    throw err;
  }

  if (action === 'PASS') return { matched: false as const };

  const likedBack = await prisma.swipe.findUnique({
    where: { fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId } },
  });
  if (likedBack?.action !== 'LIKE') return { matched: false as const };

  const [userAId, userBId] = orderPair(fromUserId, toUserId);
  const { score, breakdown } = computeScore(me, them);
  let match;
  try {
    match = await prisma.match.create({
      data: { userAId, userBId, score, breakdown: breakdown as unknown as Prisma.InputJsonValue },
    });
  } catch (err) {
    if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
    match = await prisma.match.findUniqueOrThrow({
      where: { userAId_userBId: { userAId, userBId } },
    });
  }

  // Tell the other person live (if they're online) so their Matches page updates
  emitToUsers([toUserId], 'match:new', { matchId: match.id });

  return {
    matched: true as const,
    match: { id: match.id, score: match.score, breakdown, other: toPublicProfile(them) },
  };
}

/** All my matches, newest first, each with the OTHER person's profile. */
export async function listMatches(userId: string) {
  const include = {
    userA: { include: { profile: { include: withUser } } },
    userB: { include: { profile: { include: withUser } } },
  };
  const matches = await prisma.match.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    include,
    orderBy: { createdAt: 'desc' },
  });

  const summaries = await chatSummaries(
    userId,
    matches.map((m) => m.id),
  );

  const list = matches.flatMap((m) => {
    const other = m.userAId === userId ? m.userB : m.userA;
    if (!other.profile) return []; // their profile was removed
    const { lastMessage, unread } = summaries.get(m.id)!;
    return [
      {
        id: m.id,
        score: m.score,
        breakdown: m.breakdown as unknown as ScoreLine[],
        createdAt: m.createdAt,
        other: toPublicProfile(other.profile),
        lastMessage,
        unread,
      },
    ];
  });

  // Most recent activity first: a new message or a new match
  const activity = (x: (typeof list)[number]) =>
    (x.lastMessage?.createdAt ?? x.createdAt).getTime();
  return list.sort((a, b) => activity(b) - activity(a));
}

/** Unmatch. The swipes stay, so you won't be shown each other again. */
export async function unmatch(userId: string, matchId: string) {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) throw ApiError.notFound('Match not found');
  if (match.userAId !== userId && match.userBId !== userId) throw ApiError.forbidden();
  await prisma.match.delete({ where: { id: matchId } }); // messages + meet-ups cascade
  emitToUsers([match.userAId, match.userBId], 'match:removed', { matchId });
}

/** Fit score between the viewer and each listing owner (used on the Rooms pages). */
export async function fitWithOwners(viewerId: string, ownerIds: string[]) {
  const ids = [...new Set(ownerIds)].filter((id) => id !== viewerId);
  const [me, owners] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: viewerId } }),
    prisma.profile.findMany({ where: { userId: { in: ids } } }),
  ]);
  const fit = new Map<string, number>();
  if (me) for (const o of owners) fit.set(o.userId, computeScore(me, o).score);
  return fit;
}
