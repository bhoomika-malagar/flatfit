import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { app, auth, daysFromNow, registerUser, resetDb, sampleProfile } from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

/** Registers a user and saves a profile. Returns their token and id. */
async function person(email: string, profile: Record<string, unknown> = {}) {
  const { accessToken, res } = await registerUser({ email, name: email.split('@')[0] });
  await request(app)
    .put('/api/profiles/me')
    .set(auth(accessToken))
    .send({ ...sampleProfile, ...profile });
  return { token: accessToken, id: res.body.data.user.id as string };
}

const like = (token: string, toUserId: string, action = 'LIKE') =>
  request(app).post('/api/swipes').set(auth(token)).send({ toUserId, action });

describe('GET /api/matches/candidates', () => {
  it('ranks compatible people best-first with an explanation', async () => {
    const me = await person('me@example.com');
    await person('twin@example.com'); // identical lifestyle
    await person('nightowl@example.com', { sleep: 'VERY_LATE', dishes: 4 });

    const res = await request(app).get('/api/matches/candidates').set(auth(me.token));
    expect(res.status).toBe(200);
    const list = res.body.data.candidates;
    expect(list.map((c: { profile: { name: string } }) => c.profile.name)).toEqual([
      'twin',
      'nightowl',
    ]);
    expect(list[0].score).toBe(100);
    expect(list[1].breakdown).toHaveLength(5);
  });

  it('applies the hard filters', async () => {
    const me = await person('me@example.com'); // woman, wants SAME, Hubballi, ₹7–10k, non-smoker
    await person('pune@example.com', { city: 'Pune, Maharashtra' });
    await person('rich@example.com', { budgetMin: 20000, budgetMax: 30000 });
    await person('man@example.com', { gender: 'MAN', genderPreference: 'ANY' });
    await person('smoker@example.com', { smoking: 'ANYWHERE' });
    await person('later@example.com', { moveInDate: daysFromNow(200) });
    await person('ok@example.com');

    const res = await request(app).get('/api/matches/candidates').set(auth(me.token));
    expect(
      res.body.data.candidates.map((c: { profile: { name: string } }) => c.profile.name),
    ).toEqual(['ok']);
  });

  it('hides people whose stay plans clash, and "not sure yet" fits everyone', async () => {
    const me = await person('me@example.com'); // stayLength LONG (1–2 years)
    await person('short@example.com', { stayLength: 'SHORT' }); // 2 steps away: hidden
    await person('medium@example.com', { stayLength: 'MEDIUM' }); // 1 step: fine
    await person('verylong@example.com', { stayLength: 'VERY_LONG' }); // 1 step: fine
    await person('unsure@example.com', { stayLength: 'FLEXIBLE' });

    const names = (
      await request(app).get('/api/matches/candidates').set(auth(me.token))
    ).body.data.candidates
      .map((c: { profile: { name: string } }) => c.profile.name)
      .sort();
    expect(names).toEqual(['medium', 'unsure', 'verylong']);

    // Someone who isn't sure sees everyone, including the short stay
    const unsure = await person('flex@example.com', { stayLength: 'FLEXIBLE' });
    const theirs = (await request(app).get('/api/matches/candidates').set(auth(unsure.token))).body
      .data.candidates;
    expect(theirs).toHaveLength(5);
  });

  it('asks for the quiz first if I have no profile', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app).get('/api/matches/candidates').set(auth(accessToken));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PROFILE_REQUIRED');
  });
});

describe('GET /api/matches/likes', () => {
  it('lists people who liked me until I answer, newest first', async () => {
    const me = await person('me@example.com');
    const riya = await person('riya@example.com');
    const asha = await person('asha@example.com');
    const ignored = await person('passer@example.com');
    await like(riya.token, me.id);
    await like(asha.token, me.id);
    await like(ignored.token, me.id, 'PASS'); // a pass is never shown

    const names = async () =>
      (await request(app).get('/api/matches/likes').set(auth(me.token))).body.data.likes.map(
        (l: { profile: { name: string } }) => l.profile.name,
      );
    expect(await names()).toEqual(['asha', 'riya']);

    // Liking back makes a match and removes them from the list; so does passing
    expect((await like(me.token, riya.id)).body.data.matched).toBe(true);
    await like(me.token, asha.id, 'PASS');
    expect(await names()).toEqual([]);
  });

  it('hides people I blocked', async () => {
    const me = await person('me@example.com');
    const pest = await person('pest@example.com');
    await like(pest.token, me.id);
    await request(app).post('/api/blocks').set(auth(me.token)).send({ userId: pest.id });
    const res = await request(app).get('/api/matches/likes').set(auth(me.token));
    expect(res.body.data.likes).toEqual([]);
  });
});

describe('swipes and matches', () => {
  it('creates a match only when both people like each other', async () => {
    const a = await person('anu@example.com');
    const b = await person('bina@example.com');

    const first = await like(a.token, b.id);
    expect(first.status).toBe(201);
    expect(first.body.data.matched).toBe(false);

    const second = await like(b.token, a.id);
    expect(second.body.data).toMatchObject({
      matched: true,
      match: { score: 100, other: { name: 'anu' } },
    });

    const listA = await request(app).get('/api/matches').set(auth(a.token));
    const listB = await request(app).get('/api/matches').set(auth(b.token));
    expect(listA.body.data.matches[0].other.name).toBe('bina');
    expect(listB.body.data.matches[0].other.name).toBe('anu');
  });

  it('does not match on a like + pass', async () => {
    const a = await person('anu@example.com');
    const b = await person('bina@example.com');
    await like(a.token, b.id);
    const res = await like(b.token, a.id, 'PASS');
    expect(res.body.data.matched).toBe(false);
    expect(await prisma.match.count()).toBe(0);
  });

  it('rejects swiping twice on the same person (409) and hides them from candidates', async () => {
    const a = await person('anu@example.com');
    const b = await person('bina@example.com');
    await like(a.token, b.id, 'PASS');
    expect((await like(a.token, b.id)).status).toBe(409);

    const res = await request(app).get('/api/matches/candidates').set(auth(a.token));
    expect(res.body.data.candidates).toHaveLength(0);
  });

  it('stores a pair once even if both like at the same moment', async () => {
    const a = await person('anu@example.com');
    const b = await person('bina@example.com');
    await Promise.all([like(a.token, b.id), like(b.token, a.id)]);
    expect(await prisma.match.count()).toBe(1);
  });

  it('lets either person unmatch, but nobody else', async () => {
    const a = await person('anu@example.com');
    const b = await person('bina@example.com');
    const c = await person('chitra@example.com');
    await like(a.token, b.id);
    const matchId = (await like(b.token, a.id)).body.data.match.id;

    expect((await request(app).delete(`/api/matches/${matchId}`).set(auth(c.token))).status).toBe(
      403,
    );
    expect((await request(app).delete(`/api/matches/${matchId}`).set(auth(a.token))).status).toBe(
      204,
    );
    expect(
      (await request(app).get('/api/matches').set(auth(b.token))).body.data.matches,
    ).toHaveLength(0);
  });
});
