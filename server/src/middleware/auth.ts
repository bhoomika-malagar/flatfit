import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../modules/auth/tokens.js';
import type { Role } from '../generated/prisma/enums.js';
import { prisma } from '../lib/prisma.js';

/**
 * Protects a route: requires a valid access token in
 *   Authorization: Bearer <token>
 * and puts { id, role } on req.user.
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw ApiError.unauthorized();

  try {
    const payload = verifyAccessToken(header.slice('Bearer '.length));
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    // A distinct code lets the frontend know it should refresh and retry
    if (err instanceof jwt.TokenExpiredError) {
      throw new ApiError(401, 'TOKEN_EXPIRED', 'Your session expired, refreshing');
    }
    throw ApiError.unauthorized();
  }
};

/** Use after requireAuth: requireRole('ADMIN'). Fully used in Stage 6. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };
}

/**
 * Use after requireAuth on everything except login/account routes.
 * Looks the user up on EVERY request (a fast primary-key lookup), which means:
 *  - unverified emails can't use the app until they enter their code
 *  - a suspension takes effect immediately, not when the 15-minute token expires
 */
export const requireActiveUser: RequestHandler = async (req, _res, next) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { emailVerified: true, isSuspended: true },
  });
  if (!user) throw ApiError.unauthorized();
  if (user.isSuspended) {
    throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended');
  }
  if (!user.emailVerified) {
    throw new ApiError(403, 'EMAIL_NOT_VERIFIED', 'Confirm your email to continue');
  }
  next();
};
