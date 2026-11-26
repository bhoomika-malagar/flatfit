import type { Request, Response } from 'express';
import { prisma } from '../../lib/prisma.js';
import { sendSuccess } from '../../utils/response.js';

/**
 * GET /api/health
 * Used by uptime checks and deploy platforms (Render) to confirm
 * the API is running AND can reach the database.
 */
export async function getHealth(_req: Request, res: Response) {
  let database: 'up' | 'down' = 'up';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = 'down';
  }

  const status = database === 'up' ? 'ok' : 'degraded';
  sendSuccess(
    res,
    { status, database, uptimeSeconds: Math.round(process.uptime()) },
    database === 'up' ? 200 : 503,
  );
}
