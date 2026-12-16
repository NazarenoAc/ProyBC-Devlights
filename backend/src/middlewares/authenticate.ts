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
  const verified = typeof token === 'string' ? await verifySessionToken(token) : null;
  if (!verified || !Types.ObjectId.isValid(verified.userId)) {
    throw new HttpError(401, 'Tenés que iniciar sesión');
  }

  const user = await UserModel.findById(verified.userId).select('establishmentId role isActive sessionsValidFrom');
  // A session started before the last password change or deactivation no longer works.
  // The token only keeps whole seconds, so the moment is rounded down the same way.
  const revoked = user?.sessionsValidFrom && verified.issuedAt < Math.floor(user.sessionsValidFrom.getTime() / 1000);
  const establishmentActive =
    user?.isActive &&
    !revoked &&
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
