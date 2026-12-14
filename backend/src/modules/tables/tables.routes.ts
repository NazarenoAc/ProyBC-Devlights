import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { idParams, validate } from '../../middlewares/validate.js';
import { archive, create, get, list, qr, regenerateQr, update } from './tables.controller.js';
import { createTableSchema, listTablesQuery, qrQuery, updateTableSchema } from './tables.validation.js';

// The cashier also manages the tables and their QR, as stated in CLAUDE.md and the README.
export const tablesRouter = Router();

tablesRouter.use(authenticate, authorize('ADMIN', 'CASHIER'));

tablesRouter.get('/', validate({ query: listTablesQuery }), list);
tablesRouter.post('/', validate({ body: createTableSchema }), create);
tablesRouter.get('/:id', validate({ params: idParams }), get);
tablesRouter.patch('/:id', validate({ params: idParams, body: updateTableSchema }), update);
// Logical deletion: archived tables are kept for history.
tablesRouter.delete('/:id', validate({ params: idParams }), archive);

// QR image (png or svg) and regeneration of the public token.
tablesRouter.get('/:id/qr', validate({ params: idParams, query: qrQuery }), qr);
tablesRouter.post('/:id/qr/regenerate', validate({ params: idParams }), regenerateQr);
