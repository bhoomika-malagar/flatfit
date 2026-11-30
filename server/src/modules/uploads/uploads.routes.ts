import { Router } from 'express';
import { z } from 'zod';
import { blockDemo, requireActiveUser, requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendSuccess } from '../../utils/response.js';
import { createUploadSignature, isUploadConfigured } from './cloudinary.js';
import { uploadLimit } from '../../middleware/userRateLimit.js';

export const uploadsRouter = Router();
uploadsRouter.use(requireAuth, requireActiveUser);

// POST /api/uploads/signature  { kind: 'listing' | 'avatar' | 'verification' }
uploadsRouter.post(
  '/signature',
  blockDemo,
  uploadLimit,
  validate({ body: z.object({ kind: z.enum(['listing', 'avatar', 'verification']) }) }),
  (req, res) => {
    if (!isUploadConfigured()) {
      throw new ApiError(503, 'UPLOADS_DISABLED', 'Photo uploads are not set up on this server');
    }
    sendSuccess(res, createUploadSignature(req.user!.id, req.body.kind));
  },
);
