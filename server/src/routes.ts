import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { profilesRouter } from './modules/profiles/profiles.routes.js';
import { listingsRouter } from './modules/listings/listings.routes.js';
import { matchesRouter, swipesRouter } from './modules/matching/matching.routes.js';
import { matchChatRouter, meetupsRouter, messagesRouter } from './modules/chat/chat.routes.js';
import { uploadsRouter } from './modules/uploads/uploads.routes.js';
import { safetyRouter } from './modules/safety/safety.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';

/**
 * All API routes are mounted under /api.
 * Each feature lives in its own module folder (routes → controller → service),
 * and gets registered here as it's built.
 */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/profiles', profilesRouter);
apiRouter.use('/listings', listingsRouter);
apiRouter.use('/swipes', swipesRouter);
apiRouter.use('/matches', matchesRouter);
apiRouter.use('/matches', matchChatRouter); // /matches/:id/messages, /matches/:id/meetups
apiRouter.use('/messages', messagesRouter);
apiRouter.use('/meetups', meetupsRouter);
apiRouter.use('/uploads', uploadsRouter);
apiRouter.use('/', safetyRouter); // /reports, /blocks, /verifications/me
apiRouter.use('/admin', adminRouter);
