import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError, z } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { isProduction } from '../config/env.js';

/** Any request that didn't match a route ends up here. */
export const notFound: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`No route for ${req.method} ${req.originalUrl}`));
};

/**
 * Central error handler. Express recognises it because it takes 4 arguments.
 * Express 5 also forwards errors thrown inside async handlers here automatically.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Some fields are invalid',
        details: z.flattenError(err).fieldErrors,
      },
    });
    return;
  }

  // Body wasn't valid JSON (thrown by express.json())
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({
      success: false,
      error: { code: 'BAD_JSON', message: 'The request body is not valid JSON' },
    });
    return;
  }

  // Unknown error: log everything, but never leak internals to clients in production
  console.error(err);
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: isProduction ? 'Something went wrong on our side' : String(err?.message ?? err),
    },
  });
};
