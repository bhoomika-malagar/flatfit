import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { Role } from '../../generated/prisma/enums.js';

/**
 * Two kinds of token:
 *
 * ACCESS token  – a short-lived JWT (15 min). Sent on every API call in the
 *                 Authorization header. Stateless: the server only checks the signature.
 *
 * REFRESH token – a long-lived random string (7 days) in an httpOnly cookie.
 *                 JavaScript can't read it (protects against XSS). It is stored
 *                 (hashed) in the database, so it can be revoked on logout.
 */

export type AccessPayload = { sub: string; role: Role };

export function signAccessToken(userId: string, role: Role) {
  return jwt.sign({ role } satisfies Omit<AccessPayload, 'sub'>, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: env.ACCESS_TOKEN_TTL_MINUTES * 60,
    algorithm: 'HS256',
  });
}

export function verifyAccessToken(token: string): AccessPayload {
  // Pinning the algorithm stops "alg: none" and algorithm-confusion attacks
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  if (typeof payload === 'string' || !payload.sub) throw new jwt.JsonWebTokenError('bad payload');
  return { sub: payload.sub, role: payload.role as Role };
}

/** 48 random bytes → URL-safe string. Unguessable, unlike an incrementing id. */
export function generateRefreshToken() {
  return crypto.randomBytes(48).toString('base64url');
}

/**
 * SHA-256 is fine here (unlike for passwords) because the token is already
 * long and random, so it can't be brute-forced. We only need a one-way lookup key.
 */
export function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function refreshTokenExpiry() {
  return new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}
