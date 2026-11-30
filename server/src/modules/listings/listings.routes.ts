import { Router } from 'express';
import { requireActiveUser, requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/response.js';
import {
  createListingSchema,
  listingQuerySchema,
  updateListingSchema,
} from './listings.schemas.js';
import * as listings from './listings.service.js';
import { fitWithOwners } from '../matching/matching.service.js';
import { hiddenUserIds } from '../safety/safety.service.js';
import { listingCreateLimit } from '../../middleware/userRateLimit.js';

/**
 * Everything a viewer sees about listings goes through here:
 *  - `fit`: their compatibility with the owner (null for their own rooms)
 *  - location privacy: exact address only for the owner and their matches
 */
async function present<T extends Parameters<typeof listings.presentLocation>[1][number]>(
  viewerId: string,
  items: T[],
) {
  const fit = await fitWithOwners(
    viewerId,
    items.map((l) => l.ownerId),
  );
  const located = await listings.presentLocation(viewerId, items);
  return located.map((l) => ({ ...l, fit: fit.get(l.ownerId) ?? null }));
}

export const listingsRouter = Router();
listingsRouter.use(requireAuth, requireActiveUser);

// GET /api/listings?city=Hubli&maxRent=10000&sort=rent_asc&page=1
listingsRouter.get('/', async (req, res) => {
  const query = listingQuerySchema.parse(req.query); // invalid query → 400 via errorHandler
  const page = await listings.searchListings(
    query,
    await hiddenUserIds(req.user!.id),
    req.user!.isDemo,
  );
  sendSuccess(res, { ...page, items: await present(req.user!.id, page.items) });
});

// Must be registered BEFORE '/:id', or Express would treat "mine" as an id
listingsRouter.get('/mine', async (req, res) => {
  const items = await listings.listMyListings(req.user!.id);
  sendSuccess(res, { items: await present(req.user!.id, items) });
});

listingsRouter.get('/:id', async (req, res) => {
  const listing = await listings.getListing(String(req.params.id), req.user!.isDemo);
  const [withScore] = await present(req.user!.id, [listing]);
  sendSuccess(res, { listing: withScore });
});

listingsRouter.post(
  '/',
  listingCreateLimit, // max 10 new rooms per person per day
  validate({ body: createListingSchema }),
  async (req, res) => {
    sendSuccess(res, { listing: await listings.createListing(req.user!.id, req.body) }, 201);
  },
);

listingsRouter.patch('/:id', validate({ body: updateListingSchema }), async (req, res) => {
  const listing = await listings.updateListing(String(req.params.id), req.user!, req.body);
  sendSuccess(res, { listing });
});

listingsRouter.delete('/:id', async (req, res) => {
  await listings.deleteListing(String(req.params.id), req.user!);
  res.status(204).end();
});
