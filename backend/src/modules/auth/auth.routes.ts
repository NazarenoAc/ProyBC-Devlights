import { Router, type Request } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { rateLimiter } from '../../middlewares/rate-limiter.js';
import { validate } from '../../middlewares/validate.js';
import { login, logout, me, register } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.validation.js';

export const authRouter = Router();

// Failed logins: at most 50 every 15 minutes per IP, and 5 per account (email).
// Successful logins do not count. Through the Next.js proxy every user shares one IP,
// so the IP limit is high enough that a few typos do not lock out the whole team.
const loginEmail = (req: Request) =>
  `login:${String(req.body?.email ?? '')
    .trim()
    .toLowerCase()}`;
authRouter.post(
  '/login',
  rateLimiter(50, 15, { onlyFailed: true }),
  rateLimiter(5, 15, { onlyFailed: true, key: loginEmail }),
  validate({ body: loginSchema }),
  login,
);
authRouter.post('/logout', logout);
authRouter.get('/me', authenticate, me);

// Development only (for example from Thunder Client): creates an establishment and its first admin.
// The real app has no public signup, so this route does not exist when NODE_ENV=production.
if (process.env.NODE_ENV !== 'production') {
  authRouter.post('/register', validate({ body: registerSchema }), register);
}
