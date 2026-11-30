import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import type { Prisma, Role } from '../../generated/prisma/client.js';
import type { CreateListingInput, ListingQuery, UpdateListingInput } from './listings.schemas.js';
import { destroyImages } from '../../lib/cloudinaryAdmin.js';
import { LISTING_LIFETIME_DAYS } from '../../jobs/expireListings.js';

/** Join just enough of the owner to show "Riya, 24, UX designer" on the card. */
const withOwner = {
  owner: {
    select: {
      id: true,
      name: true,
      isVerified: true,
      profile: { select: { age: true, occupation: true, photoUrl: true } },
    },
  },
} satisfies Prisma.ListingInclude;

const ORDER: Record<ListingQuery['sort'], Prisma.ListingOrderByWithRelationInput[]> = {
  // Boosted (paid) listings first, then the chosen order
  newest: [{ isBoosted: 'desc' }, { createdAt: 'desc' }],
  rent_asc: [{ isBoosted: 'desc' }, { rent: 'asc' }],
  rent_desc: [{ isBoosted: 'desc' }, { rent: 'desc' }],
};

/**
 * Search with filters + OFFSET pagination.
 * We build the WHERE clause only from filters that were actually sent.
 */
export async function searchListings(
  q: ListingQuery,
  hiddenOwnerIds: string[] = [],
  viewerIsDemo = false,
) {
  const where: Prisma.ListingWhereInput = {
    status: 'ACTIVE',
    // Hide rooms whose move-in date passed long ago, even before the clean-up job runs
    availableFrom: { gte: new Date(Date.now() - LISTING_LIFETIME_DAYS * 24 * 60 * 60 * 1000) },
    owner: {
      isSuspended: false,
      isDemo: viewerIsDemo, // demo rooms for demo people, real rooms for real people
      ...(q.verifiedOnly === 'true' && { isVerified: true }),
    },
    ...(hiddenOwnerIds.length && { ownerId: { notIn: hiddenOwnerIds } }),
    ...(q.city && { city: { equals: q.city, mode: 'insensitive' } }),
    ...(q.type && { type: q.type }),
    ...(q.bhk && { bhk: q.bhk }),
    ...((q.minRent !== undefined || q.maxRent !== undefined) && {
      rent: { gte: q.minRent, lte: q.maxRent },
    }),
  };

  // Run the count and the page query together, in one round trip
  const [total, items] = await prisma.$transaction([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      include: withOwner,
      orderBy: ORDER[q.sort],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
  ]);

  return { items, page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) };
}

export function listMyListings(ownerId: string) {
  return prisma.listing.findMany({
    where: { ownerId },
    include: withOwner,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getListing(id: string, viewerIsDemo = false) {
  const listing = await prisma.listing.findFirst({
    where: { id, owner: { isDemo: viewerIsDemo } },
    include: withOwner,
  });
  if (!listing) throw ApiError.notFound('This room is no longer listed');
  return listing;
}

export function createListing(ownerId: string, data: CreateListingInput) {
  return prisma.listing.create({ data: { ...data, ownerId }, include: withOwner });
}

/**
 * Authorization check: only the owner (or an admin) may change a listing.
 * 404 if it doesn't exist, 403 if it exists but isn't yours.
 */
async function assertCanModify(id: string, user: { id: string; role: Role }) {
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { ownerId: true, photos: true },
  });
  if (!listing) throw ApiError.notFound('This room is no longer listed');
  if (listing.ownerId !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('You can only change your own listings');
  }
  return listing;
}

export async function updateListing(
  id: string,
  user: { id: string; role: Role },
  data: UpdateListingInput,
) {
  const before = await assertCanModify(id, user);
  const listing = await prisma.listing.update({ where: { id }, data, include: withOwner });
  // Photos removed in this edit are deleted from Cloudinary too
  if (data.photos) destroyImages(before.photos.filter((url) => !data.photos!.includes(url)));
  return listing;
}

export async function deleteListing(id: string, user: { id: string; role: Role }) {
  const before = await assertCanModify(id, user);
  await prisma.listing.delete({ where: { id } });
  destroyImages(before.photos);
}

/**
 * Location privacy. Strangers see an APPROXIMATE spot (rounded to ~1 km) and no address;
 * the owner and people matched with the owner see the exact pin and address.
 * Protects people who list the flat they live in from being found by anyone.
 */
export async function presentLocation<
  T extends {
    ownerId: string;
    addressLine: string | null;
    pincode: string | null;
    latitude: number | null;
    longitude: number | null;
  },
>(viewerId: string, items: T[]) {
  const matches = await prisma.match.findMany({
    where: { OR: [{ userAId: viewerId }, { userBId: viewerId }] },
    select: { userAId: true, userBId: true },
  });
  const matchedWith = new Set(matches.map((m) => (m.userAId === viewerId ? m.userBId : m.userAId)));
  const round = (n: number | null) => (n === null ? null : Math.round(n * 100) / 100);

  return items.map((l) => {
    const exactLocation = l.ownerId === viewerId || matchedWith.has(l.ownerId);
    return exactLocation
      ? { ...l, exactLocation }
      : {
          ...l,
          addressLine: null,
          pincode: null,
          latitude: round(l.latitude),
          longitude: round(l.longitude),
          exactLocation,
        };
  });
}
