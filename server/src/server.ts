import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { closeRealtime, initRealtime } from './realtime/io.js';
import { scheduleListingExpiry } from './jobs/expireListings.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`FlatFit API running on http://localhost:${env.PORT}`);
});

// Socket.io shares the same port: it upgrades /socket.io/ requests to WebSockets
initRealtime(server);

// Archive rooms whose move-in date passed 60+ days ago (now, then every 6 hours)
scheduleListingExpiry();

/**
 * Graceful shutdown: when the platform stops us (deploy, Ctrl+C),
 * stop taking new requests, finish current ones, then close the DB pool.
 */
async function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  await closeRealtime();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
