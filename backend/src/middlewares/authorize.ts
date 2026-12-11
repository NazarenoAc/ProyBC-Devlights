import type { RequestHandler } from 'express';

import { HttpError } from '../errors/http-error.js';
import type { UserRole } from '../modules/users/user.model.js';

// Goes after authenticate: authorize('ADMIN') lets only admins through.
export function authorize(...roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!roles.includes(req.auth.role)) {
      throw new HttpError(403, 'No tenés permiso para hacer esto');
    }
    next();
  };
}
