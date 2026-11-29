import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { app, auth, registerUser, resetDb, sampleProfile } from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('profiles', () => {
  it('returns null before the quiz is taken', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app).get('/api/profiles/me').set(auth(accessToken));
    expect(res.status).toBe(200);
    expect(res.body.data.profile).toBeNull();
  });

  it('creates the profile with PUT, and replaces it on a second PUT', async () => {
    const { accessToken } = await registerUser();
    const first = await request(app)
      .put('/api/profiles/me')
      .set(auth(accessToken))
      .send(sampleProfile);
    expect(first.status).toBe(200);
    expect(first.body.data.profile).toMatchObject({
      city: 'Hubballi, Karnataka',
      food: 'EGG',
      name: 'Bhoomika',
    });

    const second = await request(app)
      .put('/api/profiles/me')
      .set(auth(accessToken))
      .send({ ...sampleProfile, food: 'VEG' });
    expect(second.body.data.profile.food).toBe('VEG');
    expect(await prisma.profile.count()).toBe(1); // upsert, not a duplicate
  });

  it('updates only the fields sent with PATCH', async () => {
    const { accessToken } = await registerUser();
    await request(app).put('/api/profiles/me').set(auth(accessToken)).send(sampleProfile);
    const res = await request(app)
      .patch('/api/profiles/me')
      .set(auth(accessToken))
      .send({ bio: 'Updated bio' });
    expect(res.status).toBe(200);
    expect(res.body.data.profile).toMatchObject({
      bio: 'Updated bio',
      city: 'Hubballi, Karnataka',
    });
  });

  it('rejects a budget where the minimum is above the maximum', async () => {
    const { accessToken } = await registerUser();
    await request(app).put('/api/profiles/me').set(auth(accessToken)).send(sampleProfile);
    const res = await request(app)
      .patch('/api/profiles/me')
      .set(auth(accessToken))
      .send({ budgetMin: 50000 });
    expect(res.status).toBe(400);
    expect(res.body.error.details.budgetMax).toBeDefined();
  });

  it('rejects invalid quiz answers', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .put('/api/profiles/me')
      .set(auth(accessToken))
      .send({ ...sampleProfile, food: 'PIZZA', age: 15 });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details)).toEqual(expect.arrayContaining(['food', 'age']));
  });

  it("shows another user's profile without their email", async () => {
    const a = await registerUser();
    const b = await registerUser({ email: 'riya@example.com', name: 'Riya' });
    await request(app).put('/api/profiles/me').set(auth(b.accessToken)).send(sampleProfile);

    const res = await request(app)
      .get(`/api/profiles/${b.res.body.data.user.id}`)
      .set(auth(a.accessToken));
    expect(res.status).toBe(200);
    expect(res.body.data.profile.name).toBe('Riya');
    expect(JSON.stringify(res.body)).not.toContain('riya@example.com');
  });

  it('requires login', async () => {
    expect((await request(app).get('/api/profiles/me')).status).toBe(401);
  });
});
