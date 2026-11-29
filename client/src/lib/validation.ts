import { z } from 'zod';

/**
 * Same rules as server/src/modules/auth/auth.schemas.ts.
 * The client checks first for instant feedback; the server checks again,
 * because anything from the browser can be bypassed.
 */
export const loginSchema = z.object({
  email: z.email('Enter a valid email, like name@example.com'),
  password: z.string().min(1, 'Enter your password'),
});

export const signupSchema = z.object({
  intent: z.enum(['NEED_ROOM', 'HAVE_ROOM']),
  name: z.string().trim().min(2, 'Enter your name'),
  email: z.email('Enter a valid email, like name@example.com'),
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .max(72, 'Use 72 characters or fewer')
    .regex(/\d/, 'Include at least one number'),
});

/** The 6-digit code we email */
export const codeField = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code from the email');

export const resetPasswordSchema = z
  .object({
    email: z.email('Enter a valid email, like name@example.com'),
    code: codeField,
    newPassword: signupSchema.shape.password,
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, {
    path: ['confirm'],
    message: "The two passwords don't match",
  });

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type SignupValues = z.infer<typeof signupSchema>;
