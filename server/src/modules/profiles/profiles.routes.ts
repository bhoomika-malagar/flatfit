import { Router, type Request, type Response } from 'express';
import { requireActiveUser, requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/response.js';
import { updateProfileSchema, upsertProfileSchema } from './profiles.schemas.js';
import * as profiles from './profiles.service.js';

/**
 * Small modules can keep their thin controller functions next to the routes.
 * Every profile route needs a logged-in user.
 */
export const profilesRouter = Router();
profilesRouter.use(requireAuth, requireActiveUser);

profilesRouter.get('/me', async (req: Request, res: Response) => {
  sendSuccess(res, { profile: await profiles.getMyProfile(req.user!.id) });
});

profilesRouter.put('/me', validate({ body: upsertProfileSchema }), async (req, res) => {
  sendSuccess(res, { profile: await profiles.upsertMyProfile(req.user!.id, req.body) });
});

profilesRouter.patch('/me', validate({ body: updateProfileSchema }), async (req, res) => {
  sendSuccess(res, { profile: await profiles.updateMyProfile(req.user!.id, req.body) });
});

profilesRouter.get('/:userId', async (req, res) => {
  sendSuccess(res, {
    profile: await profiles.getProfile(String(req.params.userId), req.user!.isDemo),
  });
});
