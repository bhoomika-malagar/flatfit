import crypto from 'node:crypto';
import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { codeEmail, sendEmail } from '../../lib/mailer.js';
import type { CodePurpose, User } from '../../generated/prisma/client.js';

/**
 * ─────────────── One-time email codes (OTP) ───────────────
 *
 *  - 6 random digits from a cryptographically secure generator (crypto.randomInt)
 *  - stored as an HMAC (a keyed hash), never as plain text
 *  - expire after 10 minutes, single use, locked after 5 wrong guesses
 *  - a new code can be requested once a minute, at most 5 per hour
 *
 * Why HMAC and not plain SHA-256? There are only a million 6-digit codes, so a plain
 * hash could be reversed by trying them all. HMAC mixes in a server secret, so a
 * leaked database alone isn't enough.
 */
const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_AFTER_MS = 60 * 1000;
const MAX_PER_HOUR = 5;

const hashCode = (code: string, userId: string) =>
  crypto.createHmac('sha256', env.JWT_ACCESS_SECRET).update(`${userId}:${code}`).digest('hex');

export async function issueCode(user: Pick<User, 'id' | 'name' | 'email'>, purpose: CodePurpose) {
  const recent = await prisma.emailCode.findMany({
    where: { userId: user.id, purpose, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    orderBy: { createdAt: 'desc' },
  });
  const last = recent[0];
  if (last && Date.now() - last.createdAt.getTime() < RESEND_AFTER_MS) {
    const wait = Math.ceil((RESEND_AFTER_MS - (Date.now() - last.createdAt.getTime())) / 1000);
    throw new ApiError(429, 'TOO_SOON', `Wait ${wait} seconds before asking for a new code`);
  }
  if (recent.length >= MAX_PER_HOUR) {
    throw new ApiError(429, 'TOO_MANY_CODES', 'Too many codes requested. Try again in an hour.');
  }

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  await prisma.$transaction([
    // Only the newest code works
    prisma.emailCode.updateMany({
      where: { userId: user.id, purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    }),
    prisma.emailCode.create({
      data: {
        userId: user.id,
        purpose,
        codeHash: hashCode(code, user.id),
        expiresAt: new Date(Date.now() + TTL_MS),
      },
    }),
  ]);

  await sendEmail({ to: user.email, toName: user.name, ...codeEmail(user.name, purpose, code) });
}

/** Checks a code and marks it used. Throws a friendly 400 if it's wrong, expired or locked. */
export async function consumeCode(userId: string, purpose: CodePurpose, code: string) {
  const current = await prisma.emailCode.findFirst({
    where: { userId, purpose, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  const invalid = new ApiError(400, 'INVALID_CODE', 'That code is wrong or has expired');
  if (!current || current.expiresAt < new Date()) throw invalid;
  if (current.attempts >= MAX_ATTEMPTS) {
    throw new ApiError(400, 'CODE_LOCKED', 'Too many wrong tries. Ask for a new code.');
  }

  // Constant-time comparison: doesn't leak how many characters matched
  const expected = Buffer.from(current.codeHash, 'hex');
  const actual = Buffer.from(hashCode(code, userId), 'hex');
  if (!crypto.timingSafeEqual(expected, actual)) {
    await prisma.emailCode.update({
      where: { id: current.id },
      data: { attempts: { increment: 1 } },
    });
    throw invalid;
  }

  // Mark used only if still unused: two parallel requests can't both succeed
  const { count } = await prisma.emailCode.updateMany({
    where: { id: current.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (count === 0) throw invalid;
}
