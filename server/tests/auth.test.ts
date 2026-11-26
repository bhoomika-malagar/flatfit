import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { app, refreshCookie, registerUser, resetDb, validUser } from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('POST /api/auth/register', () => {
  it('creates an account, returns an access token and sets an httpOnly refresh cookie', async () => {
    const { res, cookie } = await registerUser();

    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({
      name: 'Bhoomika',
      email: validUser.email,
      role: 'USER',
    });
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(cookie).toBeDefined();
    expect(res.headers['set-cookie']![0]).toMatch(/HttpOnly/);
  });

  it('never returns or stores the plain password', async () => {
    const { res } = await registerUser();
    expect(JSON.stringify(res.body)).not.toContain(validUser.password);
    expect(res.body.data.user).not.toHaveProperty('passwordHash');

    const user = await prisma.user.findUniqueOrThrow({ where: { email: validUser.email } });
    expect(user.passwordHash).not.toBe(validUser.password);
    expect(user.passwordHash).toMatch(/^\$2[aby]\$/); // bcrypt format
  });

  it('treats emails case-insensitively', async () => {
    await registerUser({ email: 'Bhoomika@Example.com' });
    const res = await request(app).post('/api/auth/login').send({
      email: 'BHOOMIKA@example.com',
      password: validUser.password,
    });
    expect(res.status).toBe(200);
  });

  it('rejects a duplicate email with 409', async () => {
    await registerUser();
    const { res } = await registerUser();
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('rejects a weak password with field-level errors', async () => {
    const { res } = await registerUser({ password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.password).toBeDefined();
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => registerUser());

  it('logs in with the right password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(res.status).toBe(200);
    expect(refreshCookie(res)).toBeDefined();
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrong-pass-1' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong-pass-1' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the user for a valid access token', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);
  });

  it('rejects requests without a token, or with a tampered one', async () => {
    const { accessToken } = await registerUser();
    expect((await request(app).get('/api/auth/me')).status).toBe(401);

    const tampered = accessToken.slice(0, -2) + (accessToken.endsWith('a') ? 'bb' : 'aa');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tampered}`);
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/refresh', () => {
  it('issues a new access token and rotates the refresh cookie', async () => {
    const { cookie } = await registerUser();
    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    const next = refreshCookie(res);
    expect(next).toBeDefined();
    expect(next).not.toBe(cookie);
  });

  it('detects reuse of an old refresh token and ends the whole session family', async () => {
    const { cookie: first } = await registerUser();
    const rotated = refreshCookie(
      await request(app).post('/api/auth/refresh').set('Cookie', first),
    )!;

    // An attacker replays the first (already used) token
    const replay = await request(app).post('/api/auth/refresh').set('Cookie', first);
    expect(replay.status).toBe(401);

    // ...so even the legitimate, newer token no longer works
    const legit = await request(app).post('/api/auth/refresh').set('Cookie', rotated);
    expect(legit.status).toBe(401);
  });

  it('rejects a missing cookie', async () => {
    expect((await request(app).post('/api/auth/refresh')).status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('revokes the refresh token so it cannot be used again', async () => {
    const { cookie } = await registerUser();
    const out = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(out.status).toBe(204);

    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(res.status).toBe(401);
  });
});

describe('PATCH /api/auth/password', () => {
  it('changes the password and logs out other sessions', async () => {
    const { accessToken, cookie } = await registerUser();
    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: validUser.password, newPassword: 'newsecret99' });
    expect(res.status).toBe(204);

    expect((await request(app).post('/api/auth/refresh').set('Cookie', cookie)).status).toBe(401);
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'newsecret99' });
    expect(login.status).toBe(200);
  });

  it('refuses when the current password is wrong', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'not-it-123', newPassword: 'newsecret99' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/auth/me', () => {
  it('deletes the account and its sessions after confirming the password', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .delete('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ password: validUser.password });
    expect(res.status).toBe(204);
    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.refreshToken.count()).toBe(0); // cascade delete
  });
});
