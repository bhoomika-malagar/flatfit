import rateLimit from 'express-rate-limit';
import { isTest } from '../config/env.js';

/**
 * Per-USER limits on actions that could be abused for spam.
 * (The login limiter is per IP, because there's no user yet at login.)
 * Use after requireAuth so req.user exists.
 */
function perUser(limit: number, windowMs: number, what: string) {
  return rateLimit({
    windowMs,
    limit,
    keyGenerator: (req) => req.user!.id,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => isTest,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: `You've ${what} a lot recently. Try again later.`,
        },
      });
    },
  });
}

const HOUR = 60 * 60 * 1000;
export const listingCreateLimit = perUser(10, 24 * HOUR, 'posted rooms');
export const messageLimit = perUser(30, 60 * 1000, 'sent messages');
export const reportLimit = perUser(10, 24 * HOUR, 'reported people');
export const swipeLimit = perUser(300, HOUR, 'swiped');
export const uploadLimit = perUser(60, HOUR, 'uploaded photos');
