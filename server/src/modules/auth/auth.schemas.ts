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

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: passwordRule,
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password to confirm'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
