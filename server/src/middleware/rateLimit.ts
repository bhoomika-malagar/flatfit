import rateLimit from 'express-rate-limit';
import { isTest } from '../config/env.js';

/**
 * Slows down password guessing: max 10 login/register attempts
 * per IP every 15 minutes. Disabled in tests.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => isTest,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many attempts. Wait 15 minutes and try again.',
      },
    });
  },
});
