import crypto from 'node:crypto';
import { z } from 'zod';
import { env } from '../../config/env.js';

/**
 * ─────────────── Photo uploads with Cloudinary ───────────────
 *
 * "Signed direct upload":
 *   1. The browser asks OUR server for a signature   (POST /api/uploads/signature)
 *   2. The browser sends the file STRAIGHT to Cloudinary with that signature
 *   3. Cloudinary returns a URL; the browser saves that URL with the listing/profile
 *
 * Why not send files through our server? Large files would tie up the API, use its
 * bandwidth and memory, and need temporary storage. Going direct is faster and cheaper.
 *
 * Why sign? Without a signature anyone could upload anything to our Cloudinary account.
 * The signature proves OUR server approved this exact upload (folder + time), and the
 * API secret never leaves the server.
 */

export const isUploadConfigured = () =>
  Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

/**
 * Cloudinary's algorithm: sort the parameters alphabetically, join as a=1&b=2,
 * append the API secret, SHA-1 hash it.
 */
export function signParams(params: Record<string, string | number>, apiSecret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto
    .createHash('sha1')
    .update(toSign + apiSecret)
    .digest('hex');
}

const FOLDERS = { listing: 'listings', avatar: 'avatars', verification: 'verifications' } as const;

export function createUploadSignature(userId: string, kind: keyof typeof FOLDERS) {
  const timestamp = Math.round(Date.now() / 1000); // Cloudinary rejects signatures older than 1 hour
  const folder = `flatfit/${FOLDERS[kind]}/${userId}`;
  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME!,
    apiKey: env.CLOUDINARY_API_KEY!,
    timestamp,
    folder,
    signature: signParams({ folder, timestamp }, env.CLOUDINARY_API_SECRET!),
  };
}

/**
 * Only accept image URLs from OUR Cloudinary account.
 * Otherwise someone could save any URL (a tracking pixel, an offensive image host)
 * as their "photo" by calling the API directly.
 */
export const cloudinaryImageUrl = z
  .string()
  .url()
  .refine(
    (url) =>
      !!env.CLOUDINARY_CLOUD_NAME &&
      url.startsWith(`https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/`),
    'Photos must be uploaded through FlatFit',
  );
