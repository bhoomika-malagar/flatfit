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

export const listingsRouter = Router();
listingsRouter.use(requireAuth);

// GET /api/listings?city=Hubli&maxRent=10000&sort=rent_asc&page=1
listingsRouter.get('/', async (req, res) => {
  const query = listingQuerySchema.parse(req.query); // invalid query → 400 via errorHandler
  sendSuccess(res, await listings.searchListings(query));
});

// Must be registered BEFORE '/:id', or Express would treat "mine" as an id
listingsRouter.get('/mine', async (req, res) => {
  sendSuccess(res, { items: await listings.listMyListings(req.user!.id) });
});

listingsRouter.get('/:id', async (req, res) => {
  sendSuccess(res, { listing: await listings.getListing(String(req.params.id)) });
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
