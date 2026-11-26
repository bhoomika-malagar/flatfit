import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { apiRouter } from './routes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

/**
 * Builds the Express app without starting it.
 * Keeping this separate from server.ts lets tests import the app
 * and send requests to it with Supertest, without opening a port.
 */
export function createApp() {
  const app = express();

  // Middleware runs top to bottom, in this order, for every request
  app.use(helmet()); // secure HTTP headers
  app.use(cors({ origin: env.CLIENT_URL, credentials: true })); // allow our frontend + cookies
  app.use(express.json({ limit: '1mb' })); // parse JSON bodies
  app.use(cookieParser()); // read cookies (refresh tokens in Stage 1)
  if (env.NODE_ENV !== 'test') app.use(morgan('dev')); // request logs

  app.use('/api', apiRouter);

  // These two must come last
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
