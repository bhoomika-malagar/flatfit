import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import type { Profile, User } from '../../generated/prisma/client.js';
import type { UpdateProfileInput, UpsertProfileInput } from './profiles.schemas.js';
import { destroyImages } from '../../lib/cloudinaryAdmin.js';

/**
 * What other people may see about someone: profile + name + verified badge.
 * Never the email or anything from the auth tables.
 */
export function toPublicProfile(
  profile: Profile & { user: Pick<User, 'name' | 'isVerified' | 'intent' | 'lastActiveAt'> },
) {
  const { user, ...rest } = profile;
  return {
    ...rest,
    name: user.name,
    isVerified: user.isVerified,
    intent: user.intent,
    lastActiveAt: user.lastActiveAt,
  };
}
export type PublicProfile = ReturnType<typeof toPublicProfile>;

const withUser = {
  user: { select: { name: true, isVerified: true, intent: true, lastActiveAt: true } },
} as const;

/** Returns null (not 404) when the quiz isn't done yet; the frontend uses that to show onboarding. */
export async function getMyProfile(userId: string) {
  const profile = await prisma.profile.findUnique({ where: { userId }, include: withUser });
  return profile ? toPublicProfile(profile) : null;
}

/**
 * upsert = "update if it exists, otherwise create".
 * Retaking the quiz uses the same endpoint as taking it for the first time.
 */
export async function upsertMyProfile(userId: string, data: UpsertProfileInput) {
  const profile = await prisma.profile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
    include: withUser,
  });
  return toPublicProfile(profile);
}

export async function updateMyProfile(userId: string, data: UpdateProfileInput) {
  const existing = await prisma.profile.findUnique({ where: { userId } });
  if (!existing) throw ApiError.notFound('Take the lifestyle quiz first');

  // The schema checks min <= max only when both are sent, so check against stored values too
  const min = data.budgetMin ?? existing.budgetMin;
  const max = data.budgetMax ?? existing.budgetMax;
  if (min > max) {
    throw ApiError.badRequest('Some fields are invalid', {
      budgetMax: ['Minimum budget must be less than maximum'],
    });
  }

  const profile = await prisma.profile.update({ where: { userId }, data, include: withUser });
  // The old photo is no longer used anywhere
  if (data.photoUrl !== undefined && existing.photoUrl && existing.photoUrl !== data.photoUrl) {
    destroyImages([existing.photoUrl]);
  }
  return toPublicProfile(profile);
}

export async function getProfile(userId: string, viewerIsDemo = false) {
  const profile = await prisma.profile.findFirst({
    where: { userId, user: { isSuspended: false, isDemo: viewerIsDemo } },
    include: withUser,
  });
  if (!profile) throw ApiError.notFound('Profile not found');
  return toPublicProfile(profile);
}
