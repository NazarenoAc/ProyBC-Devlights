import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { idParams, validate } from '../../middlewares/validate.js';
import { archive, create, get, list, update } from './tables.controller.js';
import { createTableSchema, listTablesQuery, updateTableSchema } from './tables.validation.js';

// The cashier also manages the tables and their QR, as stated in CLAUDE.md and the README.
export const tablesRouter = Router();

tablesRouter.use(authenticate, authorize('ADMIN', 'CASHIER'));

tablesRouter.get('/', validate({ query: listTablesQuery }), list);
tablesRouter.post('/', validate({ body: createTableSchema }), create);
tablesRouter.get('/:id', validate({ params: idParams }), get);
tablesRouter.patch('/:id', validate({ params: idParams, body: updateTableSchema }), update);
// Logical deletion: archived tables are kept for history.
tablesRouter.delete('/:id', validate({ params: idParams }), archive);
