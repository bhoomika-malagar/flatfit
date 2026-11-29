import { Router } from 'express';
import { z } from 'zod';
import { requireActiveUser, requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/response.js';
import * as chat from './chat.service.js';
import { messageLimit } from '../../middleware/userRateLimit.js';

const messageSchema = z.object({
  body: z.string().trim().min(1, 'Type a message').max(2000, 'Keep it under 2000 characters'),
});
const meetupSchema = z.object({
  place: z.string().trim().min(3, 'Where should you meet?').max(120),
  startsAt: z.coerce.date(),
});
const respondSchema = z.object({ status: z.enum(['ACCEPTED', 'DECLINED', 'CANCELLED']) });
const pageSchema = z.object({
  before: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

/** Mounted at /api/matches: everything here is scoped to one match (= one conversation). */
export const matchChatRouter = Router();
matchChatRouter.use(requireAuth, requireActiveUser);

matchChatRouter.get('/:id/messages', async (req, res) => {
  const { before, limit } = pageSchema.parse(req.query);
  sendSuccess(res, await chat.listMessages(String(req.params.id), req.user!.id, before, limit));
});

matchChatRouter.post(
  '/:id/messages',
  messageLimit,
  validate({ body: messageSchema }),
  async (req, res) => {
    const message = await chat.sendMessage(String(req.params.id), req.user!.id, req.body.body);
    sendSuccess(res, { message }, 201);
  },
);

matchChatRouter.post('/:id/read', async (req, res) => {
  sendSuccess(res, await chat.markRead(String(req.params.id), req.user!.id));
});

matchChatRouter.get('/:id/meetups', async (req, res) => {
  sendSuccess(res, { meetups: await chat.listMeetups(String(req.params.id), req.user!.id) });
});

matchChatRouter.post('/:id/meetups', validate({ body: meetupSchema }), async (req, res) => {
  const { place, startsAt } = req.body;
  const meetup = await chat.proposeMeetup(String(req.params.id), req.user!.id, place, startsAt);
  sendSuccess(res, { meetup }, 201);
});

/** /api/messages/:id */
export const messagesRouter = Router();
messagesRouter.use(requireAuth, requireActiveUser);
messagesRouter.delete('/:id', async (req, res) => {
  sendSuccess(res, { message: await chat.deleteMessage(String(req.params.id), req.user!.id) });
});

/** /api/meetups/:id */
export const meetupsRouter = Router();
meetupsRouter.use(requireAuth, requireActiveUser);
meetupsRouter.patch('/:id', validate({ body: respondSchema }), async (req, res) => {
  sendSuccess(res, {
    meetup: await chat.respondToMeetup(String(req.params.id), req.user!.id, req.body.status),
  });
});
