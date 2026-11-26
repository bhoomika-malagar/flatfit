import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { profilesRouter } from './modules/profiles/profiles.routes.js';
import { listingsRouter } from './modules/listings/listings.routes.js';
import { matchesRouter, swipesRouter } from './modules/matching/matching.routes.js';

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
