import { Router } from 'express';
import { z } from 'zod';
import { blockDemo, requireActiveUser, requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/response.js';
import { cloudinaryImageUrl } from '../uploads/cloudinary.js';
import * as safety from './safety.service.js';
import { reportLimit } from '../../middleware/userRateLimit.js';

const reportSchema = z.object({
  targetUserId: z.string().uuid(),
  listingId: z.string().uuid().optional(),
  reason: z.enum(['FAKE_PROFILE', 'SCAM', 'HARASSMENT', 'INAPPROPRIATE', 'OTHER']),
  details: z.string().trim().max(1000, 'Keep it under 1000 characters').default(''),
});
const blockSchema = z.object({ userId: z.string().uuid() });
const verificationSchema = z.object({
  docType: z.enum(['COLLEGE_ID', 'EMPLOYEE_ID', 'GOVT_ID']),
  docPhotoUrl: cloudinaryImageUrl,
});

/**
 * Mounted at /api itself, so login is required PER ROUTE here.
 * (A router-wide requireAuth would also catch unknown URLs and turn their 404s into 401s.)
 */
export const safetyRouter = Router();

// POST /api/reports
safetyRouter.post(
  '/reports',
  requireAuth,
  requireActiveUser,
  reportLimit,
  validate({ body: reportSchema }),
  async (req, res) => {
    const report = await safety.createReport(req.user!.id, req.body);
    sendSuccess(res, { report: { id: report.id, status: report.status } }, 201);
  },
);

// GET / POST / DELETE /api/blocks
safetyRouter.get('/blocks', requireAuth, requireActiveUser, async (req, res) => {
  sendSuccess(res, { blocked: await safety.listBlocked(req.user!.id) });
});
safetyRouter.post(
  '/blocks',
  requireAuth,
  requireActiveUser,
  validate({ body: blockSchema }),
  async (req, res) => {
    await safety.block(req.user!.id, req.body.userId);
    res.status(204).end();
  },
);
safetyRouter.delete('/blocks/:userId', requireAuth, requireActiveUser, async (req, res) => {
  await safety.unblock(req.user!.id, String(req.params.userId));
  res.status(204).end();
});

// GET / POST /api/verifications/me
safetyRouter.get('/verifications/me', requireAuth, requireActiveUser, async (req, res) => {
  sendSuccess(res, { verification: await safety.myVerification(req.user!.id) });
});
safetyRouter.post(
  '/verifications/me',
  requireAuth,
  blockDemo,
  validate({ body: verificationSchema }),
  async (req, res) => {
    const verification = await safety.requestVerification(
      req.user!.id,
      req.body.docType,
      req.body.docPhotoUrl,
    );
    sendSuccess(res, { verification }, 201);
  },
);
