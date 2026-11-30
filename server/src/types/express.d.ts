import type { Role } from '../generated/prisma/enums.js';

/**
 * Teach TypeScript that, after the requireAuth middleware runs,
 * `req.user` holds the logged-in user's id and role.
 */
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: Role; isDemo?: boolean };
    }
  }
}

export {};
