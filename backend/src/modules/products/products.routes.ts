import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { idParams, validate } from '../../middlewares/validate.js';
import { archive, create, get, list, update } from './products.controller.js';
import { createProductSchema, listProductsQuery, updateProductSchema } from './products.validation.js';

// The menu is managed by the admin only.
export const productsRouter = Router();

productsRouter.use(authenticate);

productsRouter.get('/', authorize('ADMIN', 'CASHIER'), validate({ query: listProductsQuery }), list);
productsRouter.use(authorize('ADMIN')); // todo lo de abajo, solo admin
productsRouter.post('/', validate({ body: createProductSchema }), create);
productsRouter.get('/:id', validate({ params: idParams }), get);
productsRouter.patch('/:id', validate({ params: idParams, body: updateProductSchema }), update);
// Logical deletion: archived products are kept.
productsRouter.delete('/:id', validate({ params: idParams }), archive);
