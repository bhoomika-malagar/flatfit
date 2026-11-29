import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { findContactInfo } from '../src/utils/validation.js';
import { publicIdFromUrl } from '../src/lib/cloudinaryAdmin.js';
import { expireOldListings } from '../src/jobs/expireListings.js';
import {
  app,
  auth,
  matchedPair,
  registerUser,
  resetDb,
  sampleListing,
  sampleProfile,
} from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

const DAY = 24 * 60 * 60 * 1000;

describe('contact details in public text', () => {
  it('spots phone numbers, UPI IDs and emails, without false alarms on rents', () => {
    expect(findContactInfo('Call 9876543210')).toBe('phone');
    expect(findContactInfo('call +91 98765 43210 after 6')).toBe('phone');
    expect(findContactInfo('pay token to riya@okaxis')).toBe('upi');
    expect(findContactInfo('mail me: riya.k@gmail.com')).toBe('email');
    expect(findContactInfo('2BHK for ₹9500, deposit 30000, pincode 580031')).toBeNull();
  });

  it('blocks a UPI ID in a room description', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .post('/api/listings')
      .set(auth(accessToken))
      .send({
        ...sampleListing,
        description: 'Lovely room. Send ₹2000 token to riya@ybl to book it now.',
      });
    expect(res.status).toBe(400);
    expect(res.body.error.details.description).toBeDefined();
  });
});

describe('room location privacy', () => {
  const located = {
    ...sampleListing,
    addressLine: '14, 2nd Cross, Vidyanagar',
    pincode: '580031',
    latitude: 15.36789,
    longitude: 75.12345,
  };

  it('shows the exact address to the owner and matches, and only an approximate spot to others', async () => {
    const { riya, anu } = await matchedPair();
    const stranger = await registerUser({ email: 'stranger@example.com', name: 'Stranger' });
    const id = (await request(app).post('/api/listings').set(auth(riya.token)).send(located)).body
      .data.listing.id;

    const owner = (await request(app).get(`/api/listings/${id}`).set(auth(riya.token))).body.data
      .listing;
    const match = (await request(app).get(`/api/listings/${id}`).set(auth(anu.token))).body.data
      .listing;
    const other = (await request(app).get(`/api/listings/${id}`).set(auth(stranger.accessToken)))
      .body.data.listing;

    expect(owner).toMatchObject({
      exactLocation: true,
      addressLine: located.addressLine,
      latitude: 15.36789,
    });
    expect(match).toMatchObject({ exactLocation: true, pincode: '580031' });
    expect(other).toMatchObject({
      exactLocation: false,
      addressLine: null,
      pincode: null,
      latitude: 15.37,
      longitude: 75.12,
    });
  });

  it('rejects a pin outside India and a bad pincode', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .post('/api/listings')
      .set(auth(accessToken))
      .send({ ...located, latitude: 51.5, longitude: -0.12, pincode: '12345' });
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['latitude', 'longitude', 'pincode']),
    );
  });
});

describe('stale data', () => {
  it('archives rooms whose move-in date passed 60+ days ago', async () => {
    const { res } = await registerUser();
    const ownerId = res.body.data.user.id;
    const base = {
      ...sampleListing,
      ownerId,
      deposit: 0,
      type: 'HAVE_ROOM' as const,
      bhk: '2BHK',
      furnishing: 'FURNISHED' as const,
    };
    await prisma.listing.create({
      data: { ...base, availableFrom: new Date(Date.now() - 90 * DAY) },
    });
    await prisma.listing.create({
      data: { ...base, availableFrom: new Date(Date.now() + 10 * DAY) },
    });

    expect(await expireOldListings()).toBe(1);
    expect(await prisma.listing.count({ where: { status: 'ACTIVE' } })).toBe(1);
  });

  it('hides people inactive for 2 months from Discover', async () => {
    const me = await registerUser({ email: 'me@example.com', name: 'Mee' });
    const gone = await registerUser({ email: 'gone@example.com', name: 'Gone' });
    for (const u of [me, gone]) {
      await request(app).put('/api/profiles/me').set(auth(u.accessToken)).send(sampleProfile);
    }
    await prisma.user.update({
      where: { id: gone.res.body.data.user.id },
      data: { lastActiveAt: new Date(Date.now() - 90 * DAY) },
    });
    const res = await request(app).get('/api/matches/candidates').set(auth(me.accessToken));
    expect(res.body.data.candidates).toHaveLength(0);
  });

  it("filters to verified people on the server, so it can't be bypassed", async () => {
    const me = await registerUser({ email: 'me@example.com', name: 'Mee' });
    const other = await registerUser({ email: 'other@example.com', name: 'Other' });
    for (const u of [me, other]) {
      await request(app).put('/api/profiles/me').set(auth(u.accessToken)).send(sampleProfile);
    }
    const all = await request(app).get('/api/matches/candidates').set(auth(me.accessToken));
    const verified = await request(app)
      .get('/api/matches/candidates?verifiedOnly=true')
      .set(auth(me.accessToken));
    expect(all.body.data.candidates).toHaveLength(1);
    expect(verified.body.data.candidates).toHaveLength(0);
  });
});

describe('Cloudinary clean-up', () => {
  it('finds the public id inside a Cloudinary URL', () => {
    expect(
      publicIdFromUrl(
        'https://res.cloudinary.com/demo/image/upload/v1712345/flatfit/listings/u1/abc.jpg',
      ),
    ).toBe('flatfit/listings/u1/abc');
    expect(
      publicIdFromUrl(
        'https://res.cloudinary.com/demo/image/upload/c_fill,w_600/v99/flatfit/avatars/x.png',
      ),
    ).toBe('flatfit/avatars/x');
  });
});
