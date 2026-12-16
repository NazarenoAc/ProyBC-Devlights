import { Router, type Request } from 'express';

import { rateLimiter } from '../../middlewares/rate-limiter.js';
import { validate } from '../../middlewares/validate.js';
import { getMenu, getTable } from './public.controller.js';
import { publicTableParams } from './public.validation.js';

// Public routes: no session and no cookies. They only expose what a customer may see.
export const publicRouter = Router();

publicRouter.get(
  '/tables/:qrToken',
  rateLimiter(60, 1),
  validate({ params: publicTableParams }),
  getTable,
);

// The menu is read by everyone at the table, so the limit counts per table, not per IP:
// behind the Next.js proxy every customer has the same IP.
const menuPerTable = (req: Request) => `menu:${String(req.params.qrToken)}`;

publicRouter.get(
  '/tables/:qrToken/menu',
  rateLimiter(60, 1, { key: menuPerTable }),
  validate({ params: publicTableParams }),
  getMenu,
);
