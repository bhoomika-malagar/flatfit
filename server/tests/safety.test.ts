import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import {
  app,
  auth,
  matchedPair,
  registerAdmin,
  registerUser,
  resetDb,
  sampleListing,
  validUser,
} from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

const doc = 'https://res.cloudinary.com/test-cloud/image/upload/v1/flatfit/verifications/id.jpg';

describe('blocking', () => {
  it('removes the match and chat, and hides both people from each other', async () => {
    const { riya, anu, matchId } = await matchedPair();
    await request(app)
      .post(`/api/matches/${matchId}/messages`)
      .set(auth(riya.token))
      .send({ body: 'hi' });

    const res = await request(app)
      .post('/api/blocks')
      .set(auth(anu.token))
      .send({ userId: riya.id });
    expect(res.status).toBe(204);
    expect(await prisma.match.count()).toBe(0);
    expect(await prisma.message.count()).toBe(0);

    // Blocking works both ways: Riya can't find or like Anu either
    await prisma.swipe.deleteMany(); // so swipes don't hide them anyway
    const candidates = await request(app).get('/api/matches/candidates').set(auth(riya.token));
    expect(candidates.body.data.candidates).toHaveLength(0);
    const like = await request(app)
      .post('/api/swipes')
      .set(auth(riya.token))
      .send({ toUserId: anu.id, action: 'LIKE' });
    expect(like.status).toBe(403);
  });

  it("hides a blocked person's rooms, and unblocking brings them back", async () => {
    const { riya, anu } = await matchedPair();
    await request(app).post('/api/listings').set(auth(riya.token)).send(sampleListing);

    await request(app).post('/api/blocks').set(auth(anu.token)).send({ userId: riya.id });
    let rooms = await request(app).get('/api/listings').set(auth(anu.token));
    expect(rooms.body.data.total).toBe(0);

    const list = await request(app).get('/api/blocks').set(auth(anu.token));
    expect(list.body.data.blocked[0].name).toBe('Riya');

    await request(app).delete(`/api/blocks/${riya.id}`).set(auth(anu.token));
    rooms = await request(app).get('/api/listings').set(auth(anu.token));
    expect(rooms.body.data.total).toBe(1);
  });
});

describe('reports', () => {
  it('lets a user report someone once while the report is open', async () => {
    const { riya, anu } = await matchedPair();
    const body = {
      targetUserId: riya.id,
      reason: 'SCAM',
      details: 'Asked for a deposit before meeting',
    };
    expect((await request(app).post('/api/reports').set(auth(anu.token)).send(body)).status).toBe(
      201,
    );
    expect((await request(app).post('/api/reports').set(auth(anu.token)).send(body)).status).toBe(
      409,
    );
  });

  it("doesn't let you report yourself", async () => {
    const { riya } = await matchedPair();
    const res = await request(app)
      .post('/api/reports')
      .set(auth(riya.token))
      .send({ targetUserId: riya.id, reason: 'OTHER' });
    expect(res.status).toBe(400);
  });
});

describe('admin access (RBAC)', () => {
  it('blocks normal users (403) and guests (401)', async () => {
    const { accessToken } = await registerUser();
    expect((await request(app).get('/api/admin/stats')).status).toBe(401);
    expect((await request(app).get('/api/admin/stats').set(auth(accessToken))).status).toBe(403);
  });

  it('lets admins see stats', async () => {
    const adminUser = await registerAdmin();
    const res = await request(app).get('/api/admin/stats').set(auth(adminUser.token));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ users: 1, openReports: 0 });
  });
});

describe('verification', () => {
  it('approving gives the badge and deletes the ID photo link', async () => {
    const { accessToken, res: reg } = await registerUser();
    const userId = reg.body.data.user.id;
    const adminUser = await registerAdmin();

    const sent = await request(app)
      .post('/api/verifications/me')
      .set(auth(accessToken))
      .send({ docType: 'COLLEGE_ID', docPhotoUrl: doc });
    expect(sent.status).toBe(201);
    const again = await request(app)
      .post('/api/verifications/me')
      .set(auth(accessToken))
      .send({ docType: 'COLLEGE_ID', docPhotoUrl: doc });
    expect(again.status).toBe(409);

    const queue = await request(app).get('/api/admin/verifications').set(auth(adminUser.token));
    expect(queue.body.data.verifications[0].docPhotoUrl).toBe(doc);

    const id = sent.body.data.verification.id;
    const approved = await request(app)
      .patch(`/api/admin/verifications/${id}`)
      .set(auth(adminUser.token))
      .send({ status: 'APPROVED' });
    expect(approved.body.data.verification).toMatchObject({
      status: 'APPROVED',
      docPhotoUrl: null,
      reviewedBy: { name: 'Admin' },
    });

    const me = await request(app).get('/api/auth/me').set(auth(accessToken));
    expect(me.body.data.user.isVerified).toBe(true);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).isVerified).toBe(true);
  });

  it('only accepts ID photos uploaded through FlatFit', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .post('/api/verifications/me')
      .set(auth(accessToken))
      .send({ docType: 'GOVT_ID', docPhotoUrl: 'https://example.com/aadhaar.jpg' });
    expect(res.status).toBe(400);
  });
});

describe('suspending through a report', () => {
  it('ends their sessions, stops logins and hides them, with an audit trail', async () => {
    const { riya, anu } = await matchedPair();
    const adminUser = await registerAdmin();
    const riyaLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'riya@example.com', password: validUser.password });
    const riyaCookie = (riyaLogin.headers['set-cookie'] as unknown as string[])[0]!.split(';')[0]!;

    const report = await request(app)
      .post('/api/reports')
      .set(auth(anu.token))
      .send({ targetUserId: riya.id, reason: 'HARASSMENT' });
    const acted = await request(app)
      .patch(`/api/admin/reports/${report.body.data.report.id}`)
      .set(auth(adminUser.token))
      .send({ action: 'SUSPEND', note: 'Rude messages, confirmed' });
    expect(acted.body.data.report).toMatchObject({
      status: 'RESOLVED',
      resolvedById: adminUser.id,
    });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'riya@example.com', password: validUser.password });
    expect(login.status).toBe(403);
    expect(login.body.error.code).toBe('ACCOUNT_SUSPENDED');
    expect(
      (await request(app).post('/api/auth/refresh').set('Cookie', riyaCookie)).status,
    ).not.toBe(200);

    expect((await request(app).get(`/api/profiles/${riya.id}`).set(auth(anu.token))).status).toBe(
      404,
    );
  });

  it('normal users cannot act on reports', async () => {
    const { riya, anu } = await matchedPair();
    const report = await request(app)
      .post('/api/reports')
      .set(auth(anu.token))
      .send({ targetUserId: riya.id, reason: 'OTHER' });
    const res = await request(app)
      .patch(`/api/admin/reports/${report.body.data.report.id}`)
      .set(auth(anu.token))
      .send({ action: 'DISMISS' });
    expect(res.status).toBe(403);
  });
});
