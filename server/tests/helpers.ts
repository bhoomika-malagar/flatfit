import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export const app = createApp();

/** Wipe all data between tests so each test starts from a clean database. */
export async function resetDb() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "matches", "swipes", "listings", "profiles", "refresh_tokens", "users" RESTART IDENTITY CASCADE',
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
export const sampleProfile = {
  age: 22,
  gender: 'WOMAN',
  occupation: 'CS student',
  bio: 'Early riser, chai at 8.',
  city: 'Hubli',
  areas: ['Vidyanagar'],
  budgetMin: 7000,
  budgetMax: 10000,
  moveInDate: '2027-01-01',
  genderPreference: 'SAME',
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
  city: 'Hubli',
  locality: 'Vidyanagar',
  rent: 9500,
  deposit: 30000,
  bhk: '2BHK',
  furnishing: 'SEMI_FURNISHED',
  amenities: ['Wi-Fi', 'Balcony'],
  availableFrom: '2027-01-01',
};

export function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function registerUser(overrides: Partial<typeof validUser> = {}) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ ...validUser, ...overrides });
  return { res, accessToken: res.body.data?.accessToken as string, cookie: refreshCookie(res)! };
}
