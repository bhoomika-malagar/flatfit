import { api } from './api';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Checked before uploading, so people get instant feedback (the server and Cloudinary check again). */
export function checkImage(file: File): string | null {
  if (!TYPES.includes(file.type)) return `${file.name}: use a JPG, PNG or WebP photo`;
  if (file.size > MAX_BYTES) return `${file.name}: photos must be under 5 MB`;
  return null;
}

type Signature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
};

/**
 * Signed direct upload:
 *  1. ask our API for a signature
 *  2. send the file straight to Cloudinary with it
 *  3. return the secure URL Cloudinary gives back (we save that, not the file)
 */
export async function uploadImage(
  file: File,
  kind: 'listing' | 'avatar' | 'verification',
): Promise<string> {
  const problem = checkImage(file);
  if (problem) throw new Error(problem);

  const sig = await api<Signature>('/uploads/signature', { method: 'POST', body: { kind } });

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('folder', sig.folder);
  form.append('signature', sig.signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const json = (await res.json().catch(() => null)) as {
    secure_url?: string;
    error?: { message: string };
  } | null;
  if (!res.ok || !json?.secure_url) {
    throw new Error(json?.error?.message ?? 'Upload failed. Check your connection and try again.');
  }
  return json.secure_url;
}

/**
 * Cloudinary resizes on the fly when you add options to the URL:
 *   .../image/upload/v1/x.jpg  →  .../image/upload/c_fill,w_600,h_400,q_auto,f_auto/v1/x.jpg
 * So a card loads a small, compressed image instead of the 4 MB original.
 */
export function cld(url: string, width: number, height?: number) {
  const opts = ['c_fill', `w_${width}`, height && `h_${height}`, 'q_auto', 'f_auto', 'g_auto']
    .filter(Boolean)
    .join(',');
  return url.replace('/image/upload/', `/image/upload/${opts}/`);
}
