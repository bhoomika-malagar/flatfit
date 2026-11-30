import { Router } from 'express';
import { z } from 'zod';
import { requireActiveUser, requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/response.js';
import * as matching from './matching.service.js';
import { swipeLimit } from '../../middleware/userRateLimit.js';

const swipeSchema = z.object({
  toUserId: z.string().uuid('Invalid user'),
  action: z.enum(['LIKE', 'PASS']),
});

// ── /api/swipes ──
export const swipesRouter = Router();
swipesRouter.use(requireAuth, requireActiveUser);

swipesRouter.post('/', swipeLimit, validate({ body: swipeSchema }), async (req, res) => {
  const result = await matching.swipe(req.user!.id, req.body.toUserId, req.body.action);
  sendSuccess(res, result, 201);
});

// ── /api/matches ──
export const matchesRouter = Router();
matchesRouter.use(requireAuth, requireActiveUser);

matchesRouter.get('/candidates', async (req, res) => {
  const { limit, verifiedOnly } = z
    .object({
      limit: z.coerce.number().int().min(1).max(50).default(20),
      verifiedOnly: z.enum(['true', 'false']).default('false'),
    })
    .parse(req.query);
  const candidates = await matching.getCandidates(req.user!.id, limit, verifiedOnly === 'true');
  sendSuccess(res, { candidates });
});

// People who liked me and are waiting for my answer
matchesRouter.get('/likes', async (req, res) => {
  sendSuccess(res, { likes: await matching.getLikedMe(req.user!.id) });
});

matchesRouter.get('/', async (req, res) => {
  sendSuccess(res, { matches: await matching.listMatches(req.user!.id) });
});

matchesRouter.delete('/:id', async (req, res) => {
  await matching.unmatch(req.user!.id, String(req.params.id));
  res.status(204).end();
});
