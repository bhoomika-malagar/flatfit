import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/response.js';
import * as matching from './matching.service.js';

const swipeSchema = z.object({
  toUserId: z.string().uuid('Invalid user'),
  action: z.enum(['LIKE', 'PASS']),
});

// ── /api/swipes ──
export const swipesRouter = Router();
swipesRouter.use(requireAuth);

swipesRouter.post('/', validate({ body: swipeSchema }), async (req, res) => {
  const result = await matching.swipe(req.user!.id, req.body.toUserId, req.body.action);
  sendSuccess(res, result, 201);
});

// ── /api/matches ──
export const matchesRouter = Router();
matchesRouter.use(requireAuth);

matchesRouter.get('/candidates', async (req, res) => {
  const { limit } = z
    .object({ limit: z.coerce.number().int().min(1).max(50).default(20) })
    .parse(req.query);
  sendSuccess(res, { candidates: await matching.getCandidates(req.user!.id, limit) });
});

matchesRouter.get('/', async (req, res) => {
  sendSuccess(res, { matches: await matching.listMatches(req.user!.id) });
});

matchesRouter.delete('/:id', async (req, res) => {
  await matching.unmatch(req.user!.id, String(req.params.id));
  res.status(204).end();
});
