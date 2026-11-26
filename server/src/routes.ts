import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';

/**
 * All API routes are mounted under /api.
 * Each feature lives in its own module folder (routes → controller → service),
 * and gets registered here as it's built.
 */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
// Stage 2: apiRouter.use('/profiles', profileRouter);
// Stage 3: apiRouter.use('/listings', listingRouter);
