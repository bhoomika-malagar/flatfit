import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { sentEmails } from '../src/lib/mailer.js';
import { app, auth, registerUser, resetDb, sampleListing, sampleProfile } from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

/** A user with a profile and a room. `demo: true` marks them as a shared demo account. */
async function person(email: string, demo = false) {
  const { accessToken, res } = await registerUser({ email, name: email.split('@')[0] });
  const id = res.body.data.user.id as string;
  if (demo) await prisma.user.update({ where: { id }, data: { isDemo: true } });
  const a = auth(accessToken);
  await request(app).put('/api/profiles/me').set(a).send(sampleProfile);
  const room = await request(app).post('/api/listings').set(a).send(sampleListing);
  return { auth: a, id, roomId: room.body.data.listing.id as string };
}

describe('demo accounts live apart from real people', () => {
  it('shows each group only its own people and rooms', async () => {
    const real = await person('real@example.com');
    await person('real2@example.com');
    const demo = await person('demo@flatfit.demo', true);
    await person('riya@flatfit.demo', true);

    const names = async (a: Record<string, string>) =>
      (await request(app).get('/api/matches/candidates').set(a)).body.data.candidates.map(
        (c: { profile: { name: string } }) => c.profile.name,
      );
    expect(await names(real.auth)).toEqual(['real2']);
    expect(await names(demo.auth)).toEqual(['riya']);

    const rooms = async (a: Record<string, string>) =>
      (await request(app).get('/api/listings').set(a)).body.data.items.map(
        (l: { owner: { name: string } }) => l.owner.name,
      );
    expect((await rooms(real.auth)).sort()).toEqual(['real', 'real2']);
    expect((await rooms(demo.auth)).sort()).toEqual(['demo', 'riya']);
  });

  it("won't let a demo visitor reach a real person by id", async () => {
    const real = await person('real@example.com');
    const demo = await person('demo@flatfit.demo', true);

    const like = await request(app)
      .post('/api/swipes')
      .set(demo.auth)
      .send({ toUserId: real.id, action: 'LIKE' });
    expect(like.status).toBe(404);
    expect((await request(app).get(`/api/listings/${real.roomId}`).set(demo.auth)).status).toBe(
      404,
    );
    expect((await request(app).get(`/api/profiles/${real.id}`).set(demo.auth)).status).toBe(404);
    const report = await request(app)
      .post('/api/reports')
      .set(demo.auth)
      .send({ targetUserId: real.id, reason: 'SCAM', details: 'Asked for money' });
    expect(report.status).toBe(404);
  });
});

describe('the shared demo login is locked down', () => {
  it("can't change the password, delete the account, upload or send ID", async () => {
    const demo = await person('demo@flatfit.demo', true);

    const pw = await request(app)
      .patch('/api/auth/password')
      .set(demo.auth)
      .send({ currentPassword: 'supersecret1', newPassword: 'takenover123' });
    expect(pw.status).toBe(403);
    expect(pw.body.error.code).toBe('DEMO_ACCOUNT');

    const del = await request(app)
      .delete('/api/auth/me')
      .set(demo.auth)
      .send({ password: 'supersecret1' });
    expect(del.status).toBe(403);

    const upload = await request(app)
      .post('/api/uploads/signature')
      .set(demo.auth)
      .send({ kind: 'avatar' });
    expect(upload.status).toBe(403);

    expect(await prisma.user.count({ where: { id: demo.id } })).toBe(1);
  });

  it('never sends a password reset code for a demo account', async () => {
    await person('demo@flatfit.demo', true);
    sentEmails.length = 0;
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'demo@flatfit.demo' });
    expect(res.status).toBe(200); // same answer as for any email, so nothing is revealed
    expect(sentEmails).toHaveLength(0);
  });
});
