import crypto from 'node:crypto';
import { env, isTest } from '../config/env.js';

/**
 * Deletes images from Cloudinary when they're no longer used (a removed room photo,
 * a changed profile photo, a reviewed ID document, a deleted account).
 * Without this, unused images pile up forever and cost storage.
 *
 * Best-effort: a failed clean-up is logged, never shown to the user.
 */

/** https://res.cloudinary.com/<cloud>/image/upload/<transformations>/v123/flatfit/x/abc.jpg → flatfit/x/abc */
export function publicIdFromUrl(url: string): string | null {
  const m =
    url.match(/\/image\/upload\/(?:[^/]+\/)*?v\d+\/(.+)\.[a-z0-9]+$/i) ??
    url.match(/\/image\/upload\/(.+)\.[a-z0-9]+$/i);
  return m?.[1] ?? null;
}

export function destroyImages(urls: (string | null | undefined)[]) {
  for (const url of urls) if (url) void destroyImage(url);
}

async function destroyImage(url: string) {
  const {
    CLOUDINARY_CLOUD_NAME: cloud,
    CLOUDINARY_API_KEY: key,
    CLOUDINARY_API_SECRET: secret,
  } = env;
  const publicId = publicIdFromUrl(url);
  if (isTest || !cloud || !key || !secret || !publicId || !url.includes(`/${cloud}/`)) return;

  const timestamp = Math.round(Date.now() / 1000);
  const signature = crypto
    .createHash('sha1')
    .update(`public_id=${publicId}&timestamp=${timestamp}${secret}`)
    .digest('hex');
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: key,
    signature,
  });

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/destroy`, {
      method: 'POST',
      body,
    });
    if (!res.ok) console.error('Cloudinary destroy failed', res.status, publicId);
  } catch (err) {
    console.error('Cloudinary destroy error', publicId, err);
  }
}
