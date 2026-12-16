import { Router, type Request } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authenticateCustomerSession } from '../../middlewares/authenticate-customer-session.js';
import { authorize } from '../../middlewares/authorize.js';
import { rateLimiter } from '../../middlewares/rate-limiter.js';
import { idParams, validate } from '../../middlewares/validate.js';
import { publicTableParams } from '../public/public.validation.js';
import { accept, cancel, create, current, list, resolve } from './service-requests.controller.js';
import {
  cancelServiceRequestSchema,
  createServiceRequestSchema,
  listServiceRequestsQuery,
} from './service-requests.validation.js';

// Counted per table, not per IP: behind the Next.js proxy every customer has the same IP.
const perTable = (prefix: string) => (req: Request) => `${prefix}:${String(req.params.qrToken).trim()}`;

// Mounted on /api/v1/public: the customer, from the phone, with a valid session.
export const serviceRequestsPublicRouter = Router();

// The limit also counts after a request was resolved, so a table cannot call again and again.
serviceRequestsPublicRouter.post(
  '/tables/:qrToken/service-requests',
  rateLimiter(6, 5, { key: perTable('service-request') }),
  validate({ params: publicTableParams, body: createServiceRequestSchema }),
  authenticateCustomerSession,
  create,
);
serviceRequestsPublicRouter.get(
  '/tables/:qrToken/service-requests/current',
  rateLimiter(60, 1, { key: perTable('service-request-current') }),
  validate({ params: publicTableParams }),
  authenticateCustomerSession,
  current,
);

// Mounted on /api/v1/service-requests: the cashier's screen.
export const serviceRequestsRouter = Router();

serviceRequestsRouter.use(authenticate, authorize('ADMIN', 'CASHIER'));

serviceRequestsRouter.get('/', validate({ query: listServiceRequestsQuery }), list);
serviceRequestsRouter.post('/:id/accept', validate({ params: idParams }), accept);
serviceRequestsRouter.post('/:id/resolve', validate({ params: idParams }), resolve);
serviceRequestsRouter.post('/:id/cancel', validate({ params: idParams, body: cancelServiceRequestSchema }), cancel);
