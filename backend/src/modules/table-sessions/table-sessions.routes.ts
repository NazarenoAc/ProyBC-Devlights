import { Router, type Request } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { rateLimiter } from '../../middlewares/rate-limiter.js';
import { idParams, paginationQuery, validate } from '../../middlewares/validate.js';
import { publicTableParams } from '../public/public.validation.js';
import { active, admit, close, customerSession, history, join, open } from './table-sessions.controller.js';
import { joinTableSchema, openSessionSchema } from './table-sessions.validation.js';

const staff = [authenticate, authorize('ADMIN', 'CASHIER')];

// Mounted on /api/v1/tables, next to the tables routes: sessions of one table.
export const tableSessionsByTableRouter = Router();

tableSessionsByTableRouter.post('/:id/sessions', staff, validate({ params: idParams, body: openSessionSchema }), open);
tableSessionsByTableRouter.get('/:id/sessions', staff, validate({ params: idParams, query: paginationQuery }), history);
tableSessionsByTableRouter.get('/:id/sessions/active', staff, validate({ params: idParams }), active);
// Enable the arrival of a group with a PIN (or let more customers join an occupied table).
tableSessionsByTableRouter.post('/:id/admissions', staff, validate({ params: idParams }), admit);

// Mounted on /api/v1/table-sessions.
export const tableSessionsRouter = Router();

tableSessionsRouter.post('/:id/close', staff, validate({ params: idParams }), close);

// Mounted on /api/v1/public: the customer, from the phone, with no login.
export const tableSessionsPublicRouter = Router();

// Limits count per table, not per IP: behind the Next.js proxy every customer has the same IP.
// Trimmed like the validation does, so adding spaces to the QR does not give a fresh count.
const perTable = (prefix: string) => (req: Request) => `${prefix}:${String(req.params.qrToken).trim()}`;

// Enter with the PIN. Wrong PINs are also counted on the PIN itself, which locks after a few.
tableSessionsPublicRouter.post(
  '/tables/:qrToken/join',
  rateLimiter(20, 15, { onlyFailed: true, key: perTable('join') }),
  validate({ params: publicTableParams, body: joinTableSchema }),
  join,
);
// Whether this device already entered. It never occupies the table.
tableSessionsPublicRouter.get(
  '/tables/:qrToken/session',
  rateLimiter(60, 1, { key: perTable('session') }),
  validate({ params: publicTableParams }),
  customerSession,
);
