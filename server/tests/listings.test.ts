import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { app, auth, registerUser, resetDb, sampleListing } from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

async function createListing(token: string, overrides: Record<string, unknown> = {}) {
  return request(app)
    .post('/api/listings')
    .set(auth(token))
    .send({ ...sampleListing, ...overrides });
}

describe('listings CRUD', () => {
  it('creates a listing (201) and reads it back with the owner', async () => {
    const { accessToken } = await registerUser();
    const created = await createListing(accessToken);
    expect(created.status).toBe(201);

    const res = await request(app)
      .get(`/api/listings/${created.body.data.listing.id}`)
      .set(auth(accessToken));
    expect(res.status).toBe(200);
    expect(res.body.data.listing).toMatchObject({ rent: 9500, owner: { name: 'Bhoomika' } });
  });

  it('validates the body', async () => {
    const { accessToken } = await registerUser();
    const res = await createListing(accessToken, { rent: 10, title: 'Hi' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details)).toEqual(expect.arrayContaining(['rent', 'title']));
  });

  it('lets the owner update and delete, but not someone else (403)', async () => {
    const owner = await registerUser();
    const other = await registerUser({ email: 'other@example.com' });
    const id = (await createListing(owner.accessToken)).body.data.listing.id;

    const hijack = await request(app)
      .patch(`/api/listings/${id}`)
      .set(auth(other.accessToken))
      .send({ rent: 1000 });
    expect(hijack.status).toBe(403);

    const update = await request(app)
      .patch(`/api/listings/${id}`)
      .set(auth(owner.accessToken))
      .send({ status: 'FILLED' });
    expect(update.body.data.listing.status).toBe('FILLED');

    expect(
      (await request(app).delete(`/api/listings/${id}`).set(auth(other.accessToken))).status,
    ).toBe(403);
    expect(
      (await request(app).delete(`/api/listings/${id}`).set(auth(owner.accessToken))).status,
    ).toBe(204);
    expect(
      (await request(app).get(`/api/listings/${id}`).set(auth(owner.accessToken))).status,
    ).toBe(404);
  });
});

describe('GET /api/listings (search)', () => {
  it('filters, sorts and paginates, hiding filled listings', async () => {
    const { accessToken } = await registerUser();
    for (const rent of [6000, 8000, 10000, 12000]) await createListing(accessToken, { rent });
    await createListing(accessToken, { city: 'Pune, Maharashtra', rent: 7000 });
    const filled = (await createListing(accessToken, { rent: 5000 })).body.data.listing.id;
    await request(app)
      .patch(`/api/listings/${filled}`)
      .set(auth(accessToken))
      .send({ status: 'FILLED' });

    const res = await request(app)
      .get('/api/listings?city=hubballi%2C%20karnataka&maxRent=10000&sort=rent_asc&limit=2&page=1')
      .set(auth(accessToken));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ total: 3, totalPages: 2, page: 1 });
    expect(res.body.data.items.map((l: { rent: number }) => l.rent)).toEqual([6000, 8000]);

    const page2 = await request(app)
      .get('/api/listings?city=Hubballi%2C%20Karnataka&maxRent=10000&sort=rent_asc&limit=2&page=2')
      .set(auth(accessToken));
    expect(page2.body.data.items.map((l: { rent: number }) => l.rent)).toEqual([10000]);
  });

  it('rejects a bad query string', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app).get('/api/listings?sort=random&page=0').set(auth(accessToken));
    expect(res.status).toBe(400);
  });

  it('lists only my listings at /mine', async () => {
    const a = await registerUser();
    const b = await registerUser({ email: 'b@example.com' });
    await createListing(a.accessToken);
    await createListing(b.accessToken);
    const res = await request(app).get('/api/listings/mine').set(auth(a.accessToken));
    expect(res.body.data.items).toHaveLength(1);
  });
});
