import type { Response } from 'express';

/**
 * Every successful response has the same shape:
 *   { success: true, data: ... }
 * Errors (see errorHandler) use:
 *   { success: false, error: { code, message, details? } }
 * A predictable envelope makes the frontend simpler.
 */
export function sendSuccess<T>(res: Response, data: T, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data });
}
