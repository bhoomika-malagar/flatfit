import http from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { io as connect, type Socket } from 'socket.io-client';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { closeRealtime, initRealtime } from '../src/realtime/io.js';
import { app, auth, matchedPair, registerUser, resetDb } from './helpers.js';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

const send = (token: string, matchId: string, body: string) =>
  request(app).post(`/api/matches/${matchId}/messages`).set(auth(token)).send({ body });

describe('messages', () => {
  it('lets matched people chat, and keeps outsiders out', async () => {
    const { riya, anu, matchId } = await matchedPair();
    const outsider = await registerUser({ email: 'x@example.com', name: 'Outsider' });

    expect((await send(riya.token, matchId, 'Hi Anu!')).status).toBe(201);
    expect((await send(outsider.accessToken, matchId, 'hello?')).status).toBe(403);

    const res = await request(app).get(`/api/matches/${matchId}/messages`).set(auth(anu.token));
    expect(res.body.data.messages.map((m: { body: string }) => m.body)).toEqual(['Hi Anu!']);
  });

  it('pages backwards through history with a cursor', async () => {
    const { riya, matchId } = await matchedPair();
    for (let i = 1; i <= 5; i++) await send(riya.token, matchId, `message ${i}`);

    const first = await request(app)
      .get(`/api/matches/${matchId}/messages?limit=2`)
      .set(auth(riya.token));
    expect(first.body.data.messages.map((m: { body: string }) => m.body)).toEqual([
      'message 4',
      'message 5',
    ]);
    expect(first.body.data.nextCursor).not.toBeNull();

    const older = await request(app)
      .get(`/api/matches/${matchId}/messages?limit=10&before=${first.body.data.nextCursor}`)
      .set(auth(riya.token));
    expect(older.body.data.messages).toHaveLength(3);
    expect(older.body.data.nextCursor).toBeNull();
  });

  it('shows unread counts and clears them when read', async () => {
    const { riya, anu, matchId } = await matchedPair();
    await send(riya.token, matchId, 'one');
    await send(riya.token, matchId, 'two');

    const before = await request(app).get('/api/matches').set(auth(anu.token));
    expect(before.body.data.matches[0]).toMatchObject({ unread: 2, lastMessage: { body: 'two' } });

    await request(app).post(`/api/matches/${matchId}/read`).set(auth(anu.token));
    const after = await request(app).get('/api/matches').set(auth(anu.token));
    expect(after.body.data.matches[0].unread).toBe(0);
  });

  it('soft-deletes only your own messages', async () => {
    const { riya, anu, matchId } = await matchedPair();
    const id = (await send(riya.token, matchId, 'oops')).body.data.message.id;

    expect((await request(app).delete(`/api/messages/${id}`).set(auth(anu.token))).status).toBe(
      403,
    );
    expect((await request(app).delete(`/api/messages/${id}`).set(auth(riya.token))).status).toBe(
      200,
    );

    const res = await request(app).get(`/api/matches/${matchId}/messages`).set(auth(anu.token));
    expect(res.body.data.messages[0]).toMatchObject({ body: '', deletedAt: expect.any(String) });
  });

  it('deletes the whole chat when someone unmatches', async () => {
    const { riya, matchId } = await matchedPair();
    await send(riya.token, matchId, 'bye');
    await request(app).delete(`/api/matches/${matchId}`).set(auth(riya.token));
    expect(await prisma.message.count()).toBe(0);
  });
});

describe('meet-ups', () => {
  const tomorrow = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  it('lets one person propose and only the other accept', async () => {
    const { riya, anu, matchId } = await matchedPair();
    const proposed = await request(app)
      .post(`/api/matches/${matchId}/meetups`)
      .set(auth(riya.token))
      .send({ place: 'Café Coffee Day, Vidyanagar', startsAt: tomorrow() });
    expect(proposed.status).toBe(201);
    const id = proposed.body.data.meetup.id;

    const self = await request(app)
      .patch(`/api/meetups/${id}`)
      .set(auth(riya.token))
      .send({ status: 'ACCEPTED' });
    expect(self.status).toBe(403);

    const ok = await request(app)
      .patch(`/api/meetups/${id}`)
      .set(auth(anu.token))
      .send({ status: 'ACCEPTED' });
    expect(ok.body.data.meetup.status).toBe('ACCEPTED');

    const again = await request(app)
      .patch(`/api/meetups/${id}`)
      .set(auth(anu.token))
      .send({ status: 'DECLINED' });
    expect(again.status).toBe(409);
  });

  it('rejects a time in the past', async () => {
    const { riya, matchId } = await matchedPair();
    const res = await request(app)
      .post(`/api/matches/${matchId}/meetups`)
      .set(auth(riya.token))
      .send({ place: 'Unkal Lake', startsAt: '2020-01-01T10:00:00Z' });
    expect(res.status).toBe(400);
  });
});

describe('real-time delivery (Socket.io)', () => {
  it('pushes a new message to the other person instantly', async () => {
    const { riya, anu, matchId } = await matchedPair();

    // Start a real HTTP server on a random free port, with Socket.io attached
    const server = http.createServer(app);
    initRealtime(server);
    await new Promise<void>((r) => server.listen(0, r));
    const url = `http://localhost:${(server.address() as AddressInfo).port}`;

    const socket: Socket = connect(url, { auth: { token: anu.token }, transports: ['websocket'] });
    try {
      await new Promise<void>((resolve, reject) => {
        socket.on('connect', () => resolve());
        socket.on('connect_error', reject);
      });

      const received = new Promise<{ matchId: string; message: { body: string } }>((resolve) =>
        socket.on('message:new', resolve),
      );
      await send(riya.token, matchId, 'Are you free on Saturday?');

      const event = await received;
      expect(event).toMatchObject({ matchId, message: { body: 'Are you free on Saturday?' } });
    } finally {
      socket.disconnect();
      await closeRealtime();
      await new Promise((r) => server.close(r));
    }
  });

  it('refuses a socket connection without a valid token', async () => {
    const server = http.createServer(app);
    initRealtime(server);
    await new Promise<void>((r) => server.listen(0, r));
    const url = `http://localhost:${(server.address() as AddressInfo).port}`;

    const socket = connect(url, { auth: { token: 'not-a-token' }, transports: ['websocket'] });
    try {
      const error = await new Promise<Error>((resolve) => socket.on('connect_error', resolve));
      expect(error.message).toBe('UNAUTHORIZED');
    } finally {
      socket.disconnect();
      await closeRealtime();
      await new Promise((r) => server.close(r));
    }
  });
});
