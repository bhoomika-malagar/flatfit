import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { Prisma, type User } from '../../generated/prisma/client.js';
import { generateRefreshToken, hashToken, refreshTokenExpiry, signAccessToken } from './tokens.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { consumeCode, issueCode } from './emailCodes.js';
import { verifyGoogleToken } from './google.js';
import { destroyImages } from '../../lib/cloudinaryAdmin.js';

/** The only user fields that ever leave the server. Never passwordHash. */
export function toPublicUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    intent: user.intent,
    isVerified: user.isVerified,
    emailVerified: user.emailVerified,
    isDemo: user.isDemo, // the shared demo login (the app shows a notice)
    hasPassword: user.passwordHash !== null, // Google-only accounts have none
    createdAt: user.createdAt,
  };
}
export type PublicUser = ReturnType<typeof toPublicUser>;

export type Session = { user: PublicUser; accessToken: string; refreshToken: string };

const INVALID_LOGIN = 'Email or password is incorrect';
const SUSPENDED = () =>
  new ApiError(
    403,
    'ACCOUNT_SUSPENDED',
    'This account is suspended. Write to support@flatfit.app if you think this is a mistake.',
  );

// Compared against when the email doesn't exist, so a wrong email takes
// as long as a wrong password. Otherwise response time reveals which emails are registered.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

/** Creates a refresh token row and returns the access + refresh pair. */
async function startSession(user: User, familyId: string = crypto.randomUUID()): Promise<Session> {
  const refreshToken = generateRefreshToken();
  await prisma.user.update({ where: { id: user.id }, data: { lastActiveAt: new Date() } });
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      familyId,
      expiresAt: refreshTokenExpiry(),
    },
  });
  return {
    user: toPublicUser(user),
    accessToken: signAccessToken(user.id, user.role),
    refreshToken,
  };
}

export async function register(input: RegisterInput): Promise<Session> {
  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
  try {
    const user = await prisma.user.create({
      data: { name: input.name, email: input.email, intent: input.intent, passwordHash },
    });
    // Email the verification code straight away. If sending fails, they can press "Resend".
    await issueCode(user, 'VERIFY_EMAIL').catch((err) => console.error('verification email', err));
    return startSession(user);
  } catch (err) {
    // P2002 = unique constraint failed. Letting the database enforce uniqueness
    // is race-proof, unlike "check if email exists, then insert".
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw ApiError.conflict('An account with this email already exists. Try logging in.');
    }
    throw err;
  }
}

export async function login(input: LoginInput): Promise<Session> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const ok = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw ApiError.unauthorized(INVALID_LOGIN);
  // Checked AFTER the password, so this message never reveals that an email exists
  if (user.isSuspended) throw SUSPENDED();
  return startSession(user);
}

/**
 * Refresh token ROTATION: every refresh revokes the old token and issues a new one.
 * If a token that was already used shows up again, someone copied it, so we
 * revoke every token in that login's family and force a fresh login.
 */
export async function refresh(refreshToken: string | undefined): Promise<Session> {
  if (!refreshToken) throw ApiError.unauthorized();

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(refreshToken) },
    include: { user: true },
  });
  if (!stored) throw ApiError.unauthorized();

  if (stored.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { familyId: stored.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw ApiError.unauthorized('Session ended for your security. Please log in again.');
  }
  if (stored.expiresAt < new Date())
    throw ApiError.unauthorized('Session expired. Please log in again.');
  if (stored.user.isSuspended) throw SUSPENDED();

  // Revoke-and-replace in one transaction: never two live tokens, never zero
  return prisma.$transaction(async (tx) => {
    // updateMany with revokedAt: null makes this safe if two refreshes race:
    // only one request can flip the token, the other gets count 0.
    const { count } = await tx.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) throw ApiError.unauthorized();

    const next = generateRefreshToken();
    await tx.user.update({ where: { id: stored.userId }, data: { lastActiveAt: new Date() } });
    await tx.refreshToken.create({
      data: {
        userId: stored.userId,
        tokenHash: hashToken(next),
        familyId: stored.familyId,
        expiresAt: refreshTokenExpiry(),
      },
    });
    return {
      user: toPublicUser(stored.user),
      accessToken: signAccessToken(stored.user.id, stored.user.role),
      refreshToken: next,
    };
  });
}

export async function logout(refreshToken: string | undefined) {
  if (!refreshToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(refreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('Account not found');
  return toPublicUser(user);
}

/**
 * Change the password (logs out every device).
 * Google-only accounts have no password yet, so they can set one without a current password.
 */
export async function changePassword(
  userId: string,
  currentPassword: string | undefined,
  newPassword: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('Account not found');
  if (user.passwordHash && !(await bcrypt.compare(currentPassword ?? '', user.passwordHash))) {
    throw ApiError.badRequest('Your current password is incorrect');
  }
  const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

/**
 * Deleting the user cascades to everything they own (profile, rooms, matches, chats…).
 * Password accounts confirm with their password; Google-only accounts type DELETE.
 */
export async function deleteAccount(userId: string, password?: string, confirm?: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('Account not found');
  const ok = user.passwordHash
    ? await bcrypt.compare(password ?? '', user.passwordHash)
    : confirm === 'DELETE';
  if (!ok) {
    throw ApiError.badRequest(
      user.passwordHash ? 'That password is incorrect' : 'Type DELETE to confirm',
    );
  }
  // Collect their photos BEFORE the cascade deletes the rows that point to them
  const [profile, listings, verifications] = await Promise.all([
    prisma.profile.findUnique({ where: { userId }, select: { photoUrl: true } }),
    prisma.listing.findMany({ where: { ownerId: userId }, select: { photos: true } }),
    prisma.verification.findMany({ where: { userId }, select: { docPhotoUrl: true } }),
  ]);
  await prisma.user.delete({ where: { id: userId } });
  destroyImages([
    profile?.photoUrl,
    ...listings.flatMap((l) => l.photos),
    ...verifications.map((v) => v.docPhotoUrl),
  ]);
}

/* ─────────────── Email verification ─────────────── */

export async function sendVerificationCode(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.emailVerified) throw ApiError.conflict('Your email is already verified');
  await issueCode(user, 'VERIFY_EMAIL');
}

export async function verifyEmail(userId: string, code: string) {
  await consumeCode(userId, 'VERIFY_EMAIL', code);
  const user = await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
  return toPublicUser(user);
}

/* ─────────────── Forgot password ─────────────── */

/**
 * Always answers "if that email exists, we sent a code", whether or not it does.
 * Otherwise this form would let anyone check which emails have accounts.
 */
export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  // Demo accounts are shared, so nobody can take one over with a reset
  if (!user || user.isSuspended || user.isDemo) return;
  await issueCode(user, 'RESET_PASSWORD').catch((err) => {
    if (!(err instanceof ApiError)) throw err; // "too soon" etc. stay silent
  });
}

/** Proving you received the code also proves you own the email, so it counts as verified. */
export async function resetPassword(email: string, code: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new ApiError(400, 'INVALID_CODE', 'That code is wrong or has expired');
  await consumeCode(user.id, 'RESET_PASSWORD', code);
  const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash, emailVerified: true } }),
    prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

/* ─────────────── Continue with Google ─────────────── */

/**
 * 1. Known Google account → log in.
 * 2. Email already registered with a password → link Google to that account.
 *    Safe, because Google has verified they own that email.
 * 3. Brand new → create an account without a password (they can add one later).
 */
export async function googleLogin(credential: string, intent: 'NEED_ROOM' | 'HAVE_ROOM') {
  const g = await verifyGoogleToken(credential);

  let user = await prisma.user.findUnique({ where: { googleId: g.googleId } });
  let isNew = false;
  if (!user) {
    const byEmail = await prisma.user.findUnique({ where: { email: g.email } });
    if (byEmail) {
      user = await prisma.user.update({
        where: { id: byEmail.id },
        data: { googleId: g.googleId, emailVerified: true },
      });
    } else {
      user = await prisma.user.create({
        data: { email: g.email, name: g.name, googleId: g.googleId, emailVerified: true, intent },
      });
      isNew = true;
    }
  }
  if (user.isSuspended) throw SUSPENDED();
  return { ...(await startSession(user)), isNew };
}
