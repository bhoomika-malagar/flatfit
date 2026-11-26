import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../modules/auth/tokens.js';
import type { Role } from '../generated/prisma/enums.js';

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
