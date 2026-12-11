import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { idParams, paginationQuery, validate } from '../../middlewares/validate.js';
import { create, list, update } from './users.controller.js';
import { createUserSchema, updateUserSchema } from './users.validation.js';

// Staff of the logged-in admin's establishment. Admins only.
export const usersRouter = Router();

usersRouter.use(authenticate, authorize('ADMIN'));

usersRouter.get('/', validate({ query: paginationQuery }), list);
usersRouter.post('/', validate({ body: createUserSchema }), create);
usersRouter.patch('/:id', validate({ params: idParams, body: updateUserSchema }), update);
