import type { Types } from 'mongoose';

import type { UserRole } from '../modules/users/user.model.js';

declare global {
  namespace Express {
    interface Request {
      // Logged-in staff member. Only set on routes that use the authenticate middleware.
      auth: {
        userId: Types.ObjectId;
        establishmentId: Types.ObjectId;
        role: UserRole;
      };
    }
  }
}

export {};
