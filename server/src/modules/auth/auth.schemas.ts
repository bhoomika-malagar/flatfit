import { z } from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase() // "Bhoomika@Gmail.com" and "bhoomika@gmail.com" are the same account
  .pipe(z.email('Enter a valid email, like name@example.com'));

export const passwordRule = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use 72 characters or fewer') // bcrypt only reads the first 72 bytes
  .regex(/\d/, 'Include at least one number');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(60),
  email,
  password: passwordRule,
  intent: z.enum(['NEED_ROOM', 'HAVE_ROOM']).default('NEED_ROOM'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});

/** currentPassword is optional: Google-only accounts are setting their first password. */
export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: passwordRule,
});

/** Password accounts send `password`; Google-only accounts send `confirm: "DELETE"`. */
export const deleteAccountSchema = z.object({
  password: z.string().optional(),
  confirm: z.string().optional(),
});

const code = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code');

export const verifyEmailSchema = z.object({ code });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ email, code, newPassword: passwordRule });
export const googleSchema = z.object({
  credential: z.string().min(20),
  intent: z.enum(['NEED_ROOM', 'HAVE_ROOM']).default('NEED_ROOM'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
