import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { overview } from './dashboard.controller.js';

// Operational indicators of the logged-in establishment's dashboard.
export const dashboardRouter = Router();

dashboardRouter.use(authenticate, authorize('ADMIN', 'CASHIER'));

dashboardRouter.get('/overview', overview);
