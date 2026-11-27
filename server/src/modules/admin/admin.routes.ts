import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/response.js';
import * as admin from './admin.service.js';

/**
 * Role-based access control (RBAC): every route below needs a logged-in user (401 if not)
 * whose role is ADMIN (403 if not). Two middlewares, applied once to the whole router.
 */
export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('ADMIN'));

adminRouter.get('/stats', async (_req, res) => {
  sendSuccess(res, await admin.stats());
});

adminRouter.get('/verifications', async (req, res) => {
  const { status } = z
    .object({ status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).default('PENDING') })
    .parse(req.query);
  sendSuccess(res, { verifications: await admin.listVerifications(status) });
});

adminRouter.patch(
  '/verifications/:id',
  validate({
    body: z.object({
      status: z.enum(['APPROVED', 'REJECTED']),
      note: z.string().trim().max(300).optional(),
    }),
  }),
  async (req, res) => {
    const v = await admin.reviewVerification(
      String(req.params.id),
      req.user!.id,
      req.body.status,
      req.body.note,
    );
    sendSuccess(res, { verification: v });
  },
);

adminRouter.get('/reports', async (req, res) => {
  const { status } = z
    .object({ status: z.enum(['OPEN', 'RESOLVED', 'DISMISSED']).default('OPEN') })
    .parse(req.query);
  sendSuccess(res, { reports: await admin.listReports(status) });
});

adminRouter.patch(
  '/reports/:id',
  validate({
    body: z.object({
      action: z.enum(['SUSPEND', 'DISMISS']),
      note: z.string().trim().max(300).optional(),
    }),
  }),
  async (req, res) => {
    const report = await admin.actOnReport(
      String(req.params.id),
      req.user!.id,
      req.body.action,
      req.body.note,
    );
    sendSuccess(res, { report });
  },
);

adminRouter.patch(
  '/users/:id',
  validate({ body: z.object({ isSuspended: z.boolean() }) }),
  async (req, res) => {
    sendSuccess(res, {
      user: await admin.setSuspended(String(req.params.id), req.user!.id, req.body.isSuspended),
    });
  },
);
