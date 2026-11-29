import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { sentEmails } from '../src/lib/mailer.js';
import {
  app,
  auth,
  registerUnverified,
  registerUser,
  resetDb,
  sampleProfile,
  validUser,
} from './helpers.js';

/**
 * Google is replaced with a fake for tests: we can't (and shouldn't) call Google's
 * servers from a test. The fake turns "token-for:<email>" into a verified identity.
 */
vi.mock('../src/modules/auth/google.js', () => ({
  verifyGoogleToken: async (credential: string) => {
    const email = credential.replace('token-for:', '');
    return { googleId: `g-${email}`, email, name: 'Google Person' };
  },
}));

beforeEach(async () => {
  await resetDb();
  sentEmails.length = 0;
});
afterAll(() => prisma.$disconnect());

/** The 6-digit code from the newest email sent to `to`. */
function lastCode(to: string) {
  const email = [...sentEmails].reverse().find((e) => e.to === to);
  return email?.text.match(/\b(\d{6})\b/)?.[1];
}

describe('email verification (OTP)', () => {
  it('emails a code at sign-up and blocks the app until it is entered', async () => {
    const { accessToken, res } = await registerUnverified();
    expect(res.body.data.user.emailVerified).toBe(false);
    expect(lastCode(validUser.email)).toMatch(/^\d{6}$/);

    const blocked = await request(app).get('/api/profiles/me').set(auth(accessToken));
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('EMAIL_NOT_VERIFIED');

    const wrong = await request(app)
      .post('/api/auth/verify-email')
      .set(auth(accessToken))
      .send({ code: '000000' === lastCode(validUser.email) ? '111111' : '000000' });
    expect(wrong.status).toBe(400);

    const ok = await request(app)
      .post('/api/auth/verify-email')
      .set(auth(accessToken))
      .send({ code: lastCode(validUser.email) });
    expect(ok.body.data.user.emailVerified).toBe(true);
    expect((await request(app).get('/api/profiles/me').set(auth(accessToken))).status).toBe(200);
  });

  it('never stores the code in plain text', async () => {
    await registerUnverified();
    const row = await prisma.emailCode.findFirstOrThrow();
    expect(row.codeHash).not.toBe(lastCode(validUser.email));
    expect(row.codeHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('makes you wait a minute before resending', async () => {
    const { accessToken } = await registerUnverified();
    const res = await request(app).post('/api/auth/verify-email/send').set(auth(accessToken));
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_SOON');
  });

  it('locks the code after 5 wrong tries', async () => {
    const { accessToken } = await registerUnverified();
    const right = lastCode(validUser.email)!;
    const wrong = right === '123456' ? '654321' : '123456';
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/auth/verify-email')
        .set(auth(accessToken))
        .send({ code: wrong });
    }
    const res = await request(app)
      .post('/api/auth/verify-email')
      .set(auth(accessToken))
      .send({ code: right });
    expect(res.body.error.code).toBe('CODE_LOCKED');
  });
});

describe('forgot password', () => {
  it('gives the same answer for unknown emails (no account enumeration)', async () => {
    await registerUser();
    const known = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: validUser.email });
    const unknown = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@example.com' });
    expect(known.status).toBe(200);
    expect(unknown.body).toEqual(known.body);
    expect(sentEmails.filter((e) => e.to === 'nobody@example.com')).toHaveLength(0);
  });

  it('resets the password with the emailed code and ends old sessions', async () => {
    const { cookie } = await registerUser();
    sentEmails.length = 0;
    await request(app).post('/api/auth/forgot-password').send({ email: validUser.email });

    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({ email: validUser.email, code: lastCode(validUser.email), newPassword: 'brandnew42' });
    expect(res.status).toBe(204);

    expect((await request(app).post('/api/auth/refresh').set('Cookie', cookie)).status).toBe(401);
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'brandnew42' });
    expect(login.status).toBe(200);
  });
});

describe('continue with Google', () => {
  it('creates a verified account without a password', async () => {
    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'token-for:newbie@gmail.com', intent: 'HAVE_ROOM' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      isNew: true,
      user: {
        email: 'newbie@gmail.com',
        emailVerified: true,
        hasPassword: false,
        intent: 'HAVE_ROOM',
      },
    });

    // Password login can't be used on a Google-only account…
    const pw = await request(app)
      .post('/api/auth/login')
      .send({ email: 'newbie@gmail.com', password: 'anything1' });
    expect(pw.status).toBe(401);

    // …until they set a password (no current password needed)
    const set = await request(app)
      .patch('/api/auth/password')
      .set(auth(res.body.data.accessToken))
      .send({ newPassword: 'mynewpass9' });
    expect(set.status).toBe(204);
  });

  it('links Google to an existing account with the same email', async () => {
    await registerUnverified();
    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: `token-for:${validUser.email}` });
    expect(res.body.data).toMatchObject({
      isNew: false,
      user: { emailVerified: true, hasPassword: true },
    });
    expect(await prisma.user.count()).toBe(1);
  });
});

describe('input rules', () => {
  it('rejects past move-in dates, unknown cities and phone numbers in bios', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .put('/api/profiles/me')
      .set(auth(accessToken))
      .send({
        ...sampleProfile,
        moveInDate: '2005-12-24',
        city: 'Atlantis',
        bio: 'WhatsApp me on 98765 43210',
      });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['moveInDate', 'city', 'bio']),
    );
  });
});

describe('instant suspension', () => {
  it('cuts off an already logged-in user on their next request', async () => {
    const { accessToken, res } = await registerUser();
    expect((await request(app).get('/api/profiles/me').set(auth(accessToken))).status).toBe(200);
    await prisma.user.update({ where: { id: res.body.data.user.id }, data: { isSuspended: true } });
    const after = await request(app).get('/api/profiles/me').set(auth(accessToken));
    expect(after.status).toBe(403);
    expect(after.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });
});
