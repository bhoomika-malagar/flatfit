import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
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

/** Adds `fit` (your compatibility with the owner) to each listing; null for your own. */
async function withFit<T extends { ownerId: string }>(viewerId: string, items: T[]) {
  const fit = await fitWithOwners(
    viewerId,
    items.map((l) => l.ownerId),
  );
  return items.map((l) => ({ ...l, fit: fit.get(l.ownerId) ?? null }));
}

export const listingsRouter = Router();
listingsRouter.use(requireAuth);

// GET /api/listings?city=Hubli&maxRent=10000&sort=rent_asc&page=1
listingsRouter.get('/', async (req, res) => {
  const query = listingQuerySchema.parse(req.query); // invalid query → 400 via errorHandler
  const page = await listings.searchListings(query, await hiddenUserIds(req.user!.id));
  sendSuccess(res, { ...page, items: await withFit(req.user!.id, page.items) });
});

// Must be registered BEFORE '/:id', or Express would treat "mine" as an id
listingsRouter.get('/mine', async (req, res) => {
  sendSuccess(res, { items: await listings.listMyListings(req.user!.id) });
});

listingsRouter.get('/:id', async (req, res) => {
  const listing = await listings.getListing(String(req.params.id));
  const [withScore] = await withFit(req.user!.id, [listing]);
  sendSuccess(res, { listing: withScore });
});

listingsRouter.post('/', validate({ body: createListingSchema }), async (req, res) => {
  sendSuccess(res, { listing: await listings.createListing(req.user!.id, req.body) }, 201);
});

listingsRouter.patch('/:id', validate({ body: updateListingSchema }), async (req, res) => {
  const listing = await listings.updateListing(String(req.params.id), req.user!, req.body);
  sendSuccess(res, { listing });
});

listingsRouter.delete('/:id', async (req, res) => {
  await listings.deleteListing(String(req.params.id), req.user!);
  res.status(204).end();
});
