import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { idParams, paginationQuery, validate } from '../../middlewares/validate.js';
import { active, admit, close, history, open } from './table-sessions.controller.js';
import { openSessionSchema } from './table-sessions.validation.js';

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
