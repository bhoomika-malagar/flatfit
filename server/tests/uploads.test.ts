import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { signParams } from '../src/modules/uploads/cloudinary.js';
import { app, auth, registerUser, resetDb, sampleListing, sampleProfile } from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

const photo = (name: string) =>
  `https://res.cloudinary.com/test-cloud/image/upload/v1/flatfit/listings/${name}.jpg`;

describe('upload signatures', () => {
  it("matches the worked example in Cloudinary's documentation", () => {
    const signature = signParams(
      {
        timestamp: 1315060510,
        public_id: 'sample_image',
        eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop',
      },
      'abcd',
    );
    expect(signature).toBe('bfd09f95f331f558cbd1320e67aa8d488770583e');
  });

  it('gives a logged-in user a signature for their own folder, never the secret', async () => {
    const { accessToken, res: reg } = await registerUser();
    const res = await request(app)
      .post('/api/uploads/signature')
      .set(auth(accessToken))
      .send({ kind: 'listing' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      cloudName: 'test-cloud',
      apiKey: '123456789',
      folder: `flatfit/listings/${reg.body.data.user.id}`,
      signature: expect.stringMatching(/^[a-f0-9]{40}$/),
    });
    expect(JSON.stringify(res.body)).not.toContain('test-secret');
  });

  it('requires login', async () => {
    expect(
      (await request(app).post('/api/uploads/signature').send({ kind: 'avatar' })).status,
    ).toBe(401);
  });
});

describe('saving photos', () => {
  it('stores listing photos from our Cloudinary account', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .post('/api/listings')
      .set(auth(accessToken))
      .send({ ...sampleListing, photos: [photo('a'), photo('b')] });
    expect(res.status).toBe(201);
    expect(res.body.data.listing.photos).toEqual([photo('a'), photo('b')]);
  });

  it('rejects photo URLs from anywhere else', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .post('/api/listings')
      .set(auth(accessToken))
      .send({ ...sampleListing, photos: ['https://evil.example.com/tracker.png'] });
    expect(res.status).toBe(400);
  });

  it('allows at most 6 photos', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .post('/api/listings')
      .set(auth(accessToken))
      .send({ ...sampleListing, photos: Array.from({ length: 7 }, (_, i) => photo(String(i))) });
    expect(res.status).toBe(400);
  });

  it('sets and removes a profile photo', async () => {
    const { accessToken } = await registerUser();
    await request(app).put('/api/profiles/me').set(auth(accessToken)).send(sampleProfile);
    const avatar = 'https://res.cloudinary.com/test-cloud/image/upload/v1/flatfit/avatars/me.jpg';

    const set = await request(app)
      .patch('/api/profiles/me')
      .set(auth(accessToken))
      .send({ photoUrl: avatar });
    expect(set.body.data.profile.photoUrl).toBe(avatar);

    const removed = await request(app)
      .patch('/api/profiles/me')
      .set(auth(accessToken))
      .send({ photoUrl: null });
    expect(removed.body.data.profile.photoUrl).toBeNull();
  });
});
