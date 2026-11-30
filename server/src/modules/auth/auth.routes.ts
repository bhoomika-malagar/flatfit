import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { blockDemo, requireAuth } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import * as controller from './auth.controller.js';
import {
  changePasswordSchema,
  deleteAccountSchema,
  forgotPasswordSchema,
  googleSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.schemas.js';

export const authRouter = Router();

//          method + path         middleware (in order)                     handler
authRouter.post('/register', authLimiter, validate({ body: registerSchema }), controller.register);
authRouter.post('/login', authLimiter, validate({ body: loginSchema }), controller.login);
authRouter.post('/refresh', controller.refresh);
authRouter.post('/logout', controller.logout);

authRouter.get('/me', requireAuth, controller.me);
authRouter.patch(
  '/password',
  requireAuth,
  blockDemo,
  validate({ body: changePasswordSchema }),
  controller.changePassword,
);
authRouter.delete(
  '/me',
  requireAuth,
  blockDemo,
  validate({ body: deleteAccountSchema }),
  controller.deleteAccount,
);

// Email verification (OTP)
authRouter.post('/verify-email/send', requireAuth, controller.sendVerification);
authRouter.post(
  '/verify-email',
  requireAuth,
  authLimiter,
  validate({ body: verifyEmailSchema }),
  controller.verifyEmail,
);

// Forgot password: both rate-limited, since they can be called without logging in
authRouter.post(
  '/forgot-password',
  authLimiter,
  validate({ body: forgotPasswordSchema }),
  controller.forgotPassword,
);
authRouter.post(
  '/reset-password',
  authLimiter,
  validate({ body: resetPasswordSchema }),
  controller.resetPassword,
);

// Continue with Google
authRouter.post('/google', authLimiter, validate({ body: googleSchema }), controller.google);
