import type { CookieOptions, Request, Response } from 'express';
import { env, isProduction } from '../../config/env.js';
import { sendSuccess } from '../../utils/response.js';
import * as auth from './auth.service.js';

export const REFRESH_COOKIE = 'ff_refresh';

/**
 * httpOnly  → JavaScript can't read it, so an XSS bug can't steal it
 * secure    → only sent over HTTPS (in production)
 * sameSite  → 'lax' locally (same origin via Vite proxy);
 *             'none' in production because the frontend (Vercel) and API (Render)
 *             are on different sites. 'none' requires secure.
 * path      → only sent to /api/auth/*, not to every API call
 */
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
  path: '/api/auth',
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
};

function sendSession(res: Response, session: auth.Session, status = 200) {
  res.cookie(REFRESH_COOKIE, session.refreshToken, cookieOptions);
  // The refresh token goes ONLY in the cookie, never in the JSON body
  sendSuccess(res, { user: session.user, accessToken: session.accessToken }, status);
}

function clearSession(res: Response) {
  const { maxAge: _maxAge, ...options } = cookieOptions;
  res.clearCookie(REFRESH_COOKIE, options);
}

export async function register(req: Request, res: Response) {
  sendSession(res, await auth.register(req.body), 201);
}

export async function login(req: Request, res: Response) {
  sendSession(res, await auth.login(req.body));
}

export async function refresh(req: Request, res: Response) {
  try {
    sendSession(res, await auth.refresh(req.cookies?.[REFRESH_COOKIE]));
  } catch (err) {
    clearSession(res); // a bad cookie is useless, remove it
    throw err;
  }
}

export async function logout(req: Request, res: Response) {
  await auth.logout(req.cookies?.[REFRESH_COOKIE]);
  clearSession(res);
  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  sendSuccess(res, { user: await auth.getMe(req.user!.id) });
}

export async function changePassword(req: Request, res: Response) {
  await auth.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
  clearSession(res);
  res.status(204).end();
}

export async function deleteAccount(req: Request, res: Response) {
  await auth.deleteAccount(req.user!.id, req.body.password, req.body.confirm);
  clearSession(res);
  res.status(204).end();
}

export async function sendVerification(req: Request, res: Response) {
  await auth.sendVerificationCode(req.user!.id);
  res.status(204).end();
}

export async function verifyEmail(req: Request, res: Response) {
  sendSuccess(res, { user: await auth.verifyEmail(req.user!.id, req.body.code) });
}

export async function forgotPassword(req: Request, res: Response) {
  await auth.forgotPassword(req.body.email);
  // Same answer whether or not the email exists
  sendSuccess(res, { message: 'If that email has an account, we sent a code to it.' });
}

export async function resetPassword(req: Request, res: Response) {
  await auth.resetPassword(req.body.email, req.body.code, req.body.newPassword);
  res.status(204).end();
}

export async function google(req: Request, res: Response) {
  const { isNew, ...session } = await auth.googleLogin(req.body.credential, req.body.intent);
  res.cookie(REFRESH_COOKIE, session.refreshToken, cookieOptions);
  sendSuccess(res, { user: session.user, accessToken: session.accessToken, isNew });
}
