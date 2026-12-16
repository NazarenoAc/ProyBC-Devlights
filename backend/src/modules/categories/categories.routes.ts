import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { idParams, paginationQuery, validate } from '../../middlewares/validate.js';
import { archive, create, get, list, update } from './categories.controller.js';
import { createCategorySchema, updateCategorySchema } from './categories.validation.js';

// The menu is managed by the admin only (the cashier cannot touch it).
export const categoriesRouter = Router();

categoriesRouter.use(authenticate, authorize('ADMIN'));

categoriesRouter.get('/', validate({ query: paginationQuery }), list);
categoriesRouter.post('/', validate({ body: createCategorySchema }), create);
categoriesRouter.get('/:id', validate({ params: idParams }), get);
categoriesRouter.patch('/:id', validate({ params: idParams, body: updateCategorySchema }), update);
// Logical deletion: archived categories are kept.
categoriesRouter.delete('/:id', validate({ params: idParams }), archive);
