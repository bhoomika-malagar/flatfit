import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export const app = createApp();

/** Wipe all data between tests so each test starts from a clean database. */
export async function resetDb() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "email_codes", "verifications", "blocks", "reports", "meetup_requests", "messages", "matches", "swipes", "listings", "profiles", "refresh_tokens", "users" RESTART IDENTITY CASCADE',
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

/** A complete, valid quiz + profile payload. Override fields per test. */
/** An ISO date `days` from today, so test data never falls into the past. */
export const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const sampleProfile = {
  age: 22,
  gender: 'WOMAN',
  occupation: 'CS student',
  bio: 'Early riser, chai at 8.',
  city: 'Hubballi, Karnataka',
  areas: ['Vidyanagar'],
  budgetMin: 7000,
  budgetMax: 10000,
  moveInDate: daysFromNow(40),
  genderPreference: 'SAME',
  stayLength: 'LONG',
  food: 'EGG',
  cooking: 'SOMETIMES',
  sleep: 'EARLY',
  wfh: 'RARELY',
  smoking: 'NEVER',
  drinking: 'NEVER',
  dishes: 2,
  cleaning: 'CHART',
  guests: 1,
  pets: 'OK',
};

export const sampleListing = {
  type: 'HAVE_ROOM',
  title: 'Sunny room in a 2BHK near Vidyanagar',
  description:
    'Second bedroom with its own balcony and morning light. Ten minutes to the bus stand.',
  city: 'Hubballi, Karnataka',
  locality: 'Vidyanagar',
  rent: 9500,
  deposit: 30000,
  bhk: '2BHK',
  furnishing: 'SEMI_FURNISHED',
  amenities: ['Wi-Fi', 'Balcony'],
  availableFrom: daysFromNow(40),
};

export function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

/**
 * Registers a user AND marks their email verified, like entering the emailed code.
 * Use registerUnverified() to test the verification flow itself.
 */
export async function registerUser(overrides: Partial<typeof validUser> = {}) {
  const result = await registerUnverified(overrides);
  if (result.res.status === 201) {
    const { prisma } = await import('../src/lib/prisma.js');
    await prisma.user.update({
      where: { id: result.res.body.data.user.id },
      data: { emailVerified: true },
    });
  }
  return result;
}

export async function registerUnverified(overrides: Partial<typeof validUser> = {}) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ ...validUser, ...overrides });
  return { res, accessToken: res.body.data?.accessToken as string, cookie: refreshCookie(res)! };
}

/** Two people who have matched with each other. Returns their tokens, ids and the match id. */
export async function matchedPair() {
  const make = async (email: string, name: string) => {
    const { accessToken, res } = await registerUser({ email, name });
    await request(app).put('/api/profiles/me').set(auth(accessToken)).send(sampleProfile);
    return { token: accessToken, id: res.body.data.user.id as string };
  };
  const riya = await make('riya@example.com', 'Riya');
  const anu = await make('anu@example.com', 'Anu');
  await request(app)
    .post('/api/swipes')
    .set(auth(riya.token))
    .send({ toUserId: anu.id, action: 'LIKE' });
  const res = await request(app)
    .post('/api/swipes')
    .set(auth(anu.token))
    .send({ toUserId: riya.id, action: 'LIKE' });
  return { riya, anu, matchId: res.body.data.match.id as string };
}

/** Registers a user and promotes them to ADMIN (directly in the database, like make-admin). */
export async function registerAdmin() {
  const { accessToken: _ignored, res } = await registerUser({
    email: 'admin@example.com',
    name: 'Admin',
  });
  const id = res.body.data.user.id as string;
  const { prisma } = await import('../src/lib/prisma.js');
  await prisma.user.update({ where: { id }, data: { role: 'ADMIN' } });
  // Log in again so the new token carries role: ADMIN
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@example.com', password: validUser.password });
  return { token: login.body.data.accessToken as string, id };
}
