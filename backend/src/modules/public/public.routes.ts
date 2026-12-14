import { Router } from 'express';

import { rateLimiter } from '../../middlewares/rate-limiter.js';
import { validate } from '../../middlewares/validate.js';
import { getTable } from './public.controller.js';
import { publicTableParams } from './public.validation.js';

// Public routes: no session and no cookies. They only expose what a customer may see.
export const publicRouter = Router();

// The menu of the establishment will be added here by its owner (same /public prefix).
publicRouter.get(
  '/tables/:qrToken',
  rateLimiter(60, 1),
  validate({ params: publicTableParams }),
  getTable,
);
