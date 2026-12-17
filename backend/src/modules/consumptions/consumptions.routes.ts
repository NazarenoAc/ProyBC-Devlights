import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { idParams, validate } from '../../middlewares/validate.js';
import { correct, create, list, voidLine } from './consumptions.controller.js';
import {
  consumptionParams,
  correctConsumptionSchema,
  createConsumptionSchema,
  voidConsumptionSchema,
} from './consumptions.validation.js';

const staff = [authenticate, authorize('ADMIN', 'CASHIER')];

// Mounted on /api/v1/table-sessions.
export const consumptionsRouter = Router();

consumptionsRouter.get('/:id/consumptions', staff, validate({ params: idParams }), list);
consumptionsRouter.post(
  '/:id/consumptions',
  staff,
  validate({ params: idParams, body: createConsumptionSchema }),
  create,
);
consumptionsRouter.post(
  '/:id/consumptions/:consumptionId/void',
  staff,
  validate({ params: consumptionParams, body: voidConsumptionSchema }),
  voidLine,
);
consumptionsRouter.post(
  '/:id/consumptions/:consumptionId/correct',
  staff,
  validate({ params: consumptionParams, body: correctConsumptionSchema }),
  correct,
);
