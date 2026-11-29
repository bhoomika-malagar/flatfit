import { prisma } from '../lib/prisma.js';

/**
 * Rooms whose "available from" date passed 60+ days ago are almost certainly filled.
 * Archive them so search results stay fresh, even if the owner forgets.
 * (Search also hides them immediately; this keeps the data tidy.)
 */
export const LISTING_LIFETIME_DAYS = 60;

export async function expireOldListings() {
  const cutoff = new Date(Date.now() - LISTING_LIFETIME_DAYS * 24 * 60 * 60 * 1000);
  const { count } = await prisma.listing.updateMany({
    where: { status: 'ACTIVE', availableFrom: { lt: cutoff } },
    data: { status: 'ARCHIVED' },
  });
  return count;
}

/** Runs once at start-up, then every 6 hours. `unref` lets the process exit normally. */
export function scheduleListingExpiry() {
  const run = () =>
    expireOldListings()
      .then((n) => n && console.log(`Archived ${n} old listing(s)`))
      .catch((err) => console.error('expireOldListings failed', err));
  void run();
  setInterval(run, 6 * 60 * 60 * 1000).unref();
}
