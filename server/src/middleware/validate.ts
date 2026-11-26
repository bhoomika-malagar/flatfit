import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

/**
 * validate({ body: schema }) checks the request before the controller runs.
 * On success the parsed (cleaned, typed) body replaces req.body.
 * On failure Zod throws, and errorHandler turns it into a 400 with field errors.
 *
 * Query and params validation is added in Stage 3, when listings need filters.
 */
export function validate(schemas: { body?: ZodType }): RequestHandler {
  return (req, _res, next) => {
    if (schemas.body) req.body = schemas.body.parse(req.body ?? {});
    next();
  };
}
