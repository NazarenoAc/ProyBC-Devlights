import { Router, type Request } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authenticateCustomerSession } from '../../middlewares/authenticate-customer-session.js';
import { authorize } from '../../middlewares/authorize.js';
import { rateLimiter } from '../../middlewares/rate-limiter.js';
import { idParams, validate } from '../../middlewares/validate.js';
import { publicTableParams } from '../public/public.validation.js';
import { getBill } from './bills.service.js';

// Mounted on /api/v1/table-sessions: the staff can see the bill of any of their sessions.
export const billsRouter = Router();

billsRouter.get(
  '/:id/bill',
  authenticate,
  authorize('ADMIN', 'CASHIER'),
  validate({ params: idParams }),
  async (req, res) => {
    const { id } = req.params as { id: string };
    res.json(await getBill(req.auth.establishmentId, id));
  },
);

// Mounted on /api/v1/public: the customer only sees the bill of their own session.
export const billsPublicRouter = Router();

billsPublicRouter.get(
  '/tables/:qrToken/bill',
  rateLimiter(120, 1, { key: (req: Request) => `bill:${String(req.params.qrToken).trim()}` }),
  validate({ params: publicTableParams }),
  authenticateCustomerSession,
  async (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(await getBill(req.customer.establishmentId, req.customer.tableSessionId));
  },
);
