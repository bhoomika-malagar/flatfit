import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import type { Prisma, Role } from '../../generated/prisma/client.js';
import type { CreateListingInput, ListingQuery, UpdateListingInput } from './listings.schemas.js';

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
export async function searchListings(q: ListingQuery, hiddenOwnerIds: string[] = []) {
  const where: Prisma.ListingWhereInput = {
    status: 'ACTIVE',
    owner: { isSuspended: false },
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

export async function getListing(id: string) {
  const listing = await prisma.listing.findUnique({ where: { id }, include: withOwner });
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
  const listing = await prisma.listing.findUnique({ where: { id }, select: { ownerId: true } });
  if (!listing) throw ApiError.notFound('This room is no longer listed');
  if (listing.ownerId !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('You can only change your own listings');
  }
}

export async function updateListing(
  id: string,
  user: { id: string; role: Role },
  data: UpdateListingInput,
) {
  await assertCanModify(id, user);
  return prisma.listing.update({ where: { id }, data, include: withOwner });
}

export async function deleteListing(id: string, user: { id: string; role: Role }) {
  await assertCanModify(id, user);
  await prisma.listing.delete({ where: { id } });
}
