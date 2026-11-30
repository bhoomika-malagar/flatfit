import 'dotenv/config';
import { z } from 'zod';

/**
 * Validate environment variables once, at startup.
 * If something is missing or malformed the server refuses to boot,
 * instead of crashing later with a confusing error deep in a request.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().url(),
  // Website address(es) allowed to call the API. Several? Separate with commas.
  CLIENT_URL: z
    .string()
    .default('http://localhost:5173')
    .transform((v) => v.split(',').map((u) => u.trim().replace(/\/$/, '')))
    .pipe(z.array(z.url()).min(1)),

  // How many proxies sit in front of the API (Vercel + Render = 2), so we can read
  // the visitor's real IP for rate limiting. 0 locally.
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),

  // Auth (Stage 1)
  JWT_ACCESS_SECRET: z.string().min(32, 'Use at least 32 random characters'),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),

  // Photo uploads (Stage 6). Optional: without them the app works, uploads are just disabled.
  CLOUDINARY_CLOUD_NAME: z.string().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().min(1).optional(),

  // Email (Stage 8). FlatFit's Gmail via the Gmail API (run `npm run gmail:connect -w server`),
  // or Brevo as a backup. With neither, codes are printed in the server terminal instead.
  GMAIL_CLIENT_ID: z.string().min(1).optional(),
  GMAIL_CLIENT_SECRET: z.string().min(1).optional(),
  GMAIL_REFRESH_TOKEN: z.string().min(1).optional(),
  BREVO_API_KEY: z.string().min(1).optional(),
  MAIL_FROM_EMAIL: z.string().email().optional(),
  MAIL_FROM_NAME: z.string().default('FlatFit'),

  // Continue with Google (Stage 8). Without it the Google button is hidden.
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
});

const parsed = envSchema
  .refine((e) => e.NODE_ENV !== 'production' || !e.JWT_ACCESS_SECRET.startsWith('change-me'), {
    path: ['JWT_ACCESS_SECRET'],
    message: 'Set a real random secret in production',
  })
  // A setting left blank (KEY= in .env, or an empty box on Render) means "not set"
  .safeParse(
    Object.fromEntries(
      Object.entries(process.env).filter(([, v]) => v !== undefined && v.trim() !== ''),
    ),
  );

if (!parsed.success) {
  console.error('Invalid environment variables:', z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
