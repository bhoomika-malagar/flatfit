import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export const app = createApp();

/** Wipe all data between tests so each test starts from a clean database. */
export async function resetDb() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "refresh_tokens", "users" RESTART IDENTITY CASCADE',
  );
}

export const validUser = {
  name: 'Bhoomika',
  email: 'bhoomika@example.com',
  password: 'flatmate123',
  intent: 'NEED_ROOM' as const,
};

/** Pulls the refresh cookie out of a response's Set-Cookie header. */
export function refreshCookie(res: request.Response) {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  return raw?.find((c) => c.startsWith('ff_refresh='))?.split(';')[0];
}

export async function registerUser(overrides: Partial<typeof validUser> = {}) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ ...validUser, ...overrides });
  return { res, accessToken: res.body.data?.accessToken as string, cookie: refreshCookie(res)! };
}
