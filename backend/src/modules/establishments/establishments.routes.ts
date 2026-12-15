import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { get, update } from './establishments.controller.js';
import { updateEstablishmentSchema } from './establishments.validation.js';

// The logged-in user's own establishment. There is no id in the URL: it comes from req.auth.
export const establishmentRouter = Router();

establishmentRouter.get('/', authenticate, get);
establishmentRouter.patch('/', authenticate, authorize('ADMIN'), validate({ body: updateEstablishmentSchema }), update);
