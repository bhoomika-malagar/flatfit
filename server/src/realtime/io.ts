import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { verifyAccessToken } from '../modules/auth/tokens.js';

/**
 * ─────────────── Real-time with Socket.io ───────────────
 *
 * HTTP is request → response: the browser has to ask. For chat, the SERVER needs
 * to push new messages the moment they arrive. A WebSocket is a connection that
 * stays open, so either side can send at any time.
 *
 * Design:
 *  - Messages are SENT over normal REST (POST /api/matches/:id/messages): validation,
 *    auth and error handling are reused, and the message is safely in the database first.
 *  - The server then PUSHES events over the socket to both people.
 *  - Every connected user joins a private room "user:<id>". Pushing to a user means
 *    emitting to their room, which reaches all their open tabs and devices.
 */

let io: Server | null = null;

export const userRoom = (userId: string) => `user:${userId}`;

export function initRealtime(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  // Runs once per connection attempt, before 'connection'. Same JWT as the REST API.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) throw new Error('missing token');
      socket.data.userId = verifyAccessToken(token).sub;
      next();
    } catch {
      next(new Error('UNAUTHORIZED')); // client refreshes its token and reconnects
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    void socket.join(userRoom(userId));

    // "Riya is typing…": forwarded to the other person only, never stored
    socket.on('typing', async (payload: { matchId?: string }) => {
      if (typeof payload?.matchId !== 'string') return;
      const match = await prisma.match.findUnique({ where: { id: payload.matchId } });
      if (!match || (match.userAId !== userId && match.userBId !== userId)) return;
      const otherId = match.userAId === userId ? match.userBId : match.userAId;
      io?.to(userRoom(otherId)).emit('typing', { matchId: match.id, userId });
    });
  });

  return io;
}

/** Push an event to one or more users. A no-op in tests that don't start the socket server. */
export function emitToUsers(userIds: string[], event: string, payload: unknown) {
  if (!io) return;
  io.to(userIds.map(userRoom)).emit(event, payload);
}

export function closeRealtime() {
  return new Promise<void>((resolve) => {
    if (!io) return resolve();
    void io.close(() => resolve());
    io = null;
  });
}
