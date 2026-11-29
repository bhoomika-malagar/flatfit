import { OAuth2Client } from 'google-auth-library';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

/**
 * "Continue with Google" uses Google Identity Services:
 *   1. The browser shows Google's button; the person picks their account.
 *   2. Google gives the browser an ID TOKEN: a JWT signed by Google saying
 *      "this is user <sub>, email <x>, verified: true", meant for OUR client id.
 *   3. The browser sends it to POST /api/auth/google, and we verify it here:
 *      Google's signature, expiry, and that the audience is our client id.
 *
 * We never see the person's Google password, and we don't need a client secret
 * for this flow, only the public client id.
 */
const client = new OAuth2Client();

export type GoogleIdentity = { googleId: string; email: string; name: string };

export async function verifyGoogleToken(credential: string): Promise<GoogleIdentity> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new ApiError(503, 'GOOGLE_DISABLED', 'Google sign-in is not set up on this server');
  }
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const p = ticket.getPayload();
    if (!p?.sub || !p.email) throw new Error('missing claims');
    if (!p.email_verified)
      throw new ApiError(400, 'EMAIL_NOT_VERIFIED', 'Verify your Google email first');
    return {
      googleId: p.sub,
      email: p.email.toLowerCase(),
      name: p.name ?? p.email.split('@')[0]!,
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw ApiError.unauthorized('Google sign-in failed. Try again.');
  }
}
