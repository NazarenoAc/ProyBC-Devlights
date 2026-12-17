import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { paginationQuery, validate } from '../../middlewares/validate.js';
import { activity, overview } from './dashboard.controller.js';

// Operational indicators of the logged-in establishment's dashboard.
export const dashboardRouter = Router();

dashboardRouter.use(authenticate, authorize('ADMIN', 'CASHIER'));

dashboardRouter.get('/overview', overview);
dashboardRouter.get('/activity', validate({ query: paginationQuery }), activity);
