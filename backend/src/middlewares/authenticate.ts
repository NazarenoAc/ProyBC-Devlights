import type { RequestHandler } from 'express';
import { Types } from 'mongoose';

import { HttpError } from '../errors/http-error.js';
import { SESSION_COOKIE, verifySessionToken } from '../modules/auth/auth.token.js';
import { EstablishmentModel } from '../modules/establishments/establishment.model.js';
import { UserModel, type UserRole } from '../modules/users/user.model.js';

// Lets the request through only with a valid staff session, and leaves the user in req.auth.
// It checks the database on every request, so a deactivated user is locked out right away.
export const authenticate: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const userId = typeof token === 'string' ? await verifySessionToken(token) : null;
  if (!userId || !Types.ObjectId.isValid(userId)) {
    throw new HttpError(401, 'Tenés que iniciar sesión');
  }

  const user = await UserModel.findById(userId).select('establishmentId role isActive');
  const establishmentActive =
    user?.isActive &&
    (await EstablishmentModel.exists({
      _id: user.establishmentId,
      isActive: true,
    }));
  if (!user || !establishmentActive) {
    throw new HttpError(401, 'Tenés que iniciar sesión');
  }

  req.auth = {
    userId: user._id,
    establishmentId: user.establishmentId,
    role: user.role as UserRole,
  };
  next();
};
