import type { RequestHandler } from 'express';

import { HttpError } from '../errors/http-error.js';
import {
  CUSTOMER_COOKIE,
  findCustomerAccess,
  findPublicTable,
} from '../modules/table-sessions/customer-access.service.js';

// For the customer's private actions on /public/tables/:qrToken/... (call the waiter, see or ask
// for the bill). It lets the request through only if this device entered with the PIN, its
// credential is still valid, the session is still open and it belongs to the table of this QR.
// Leaves the table and session in req.customer. Use it after validating the qrToken param.
export const authenticateCustomerSession: RequestHandler = async (req, _res, next) => {
  const { qrToken } = req.params as { qrToken: string };
  const table = await findPublicTable(qrToken);

  const token: unknown = req.cookies?.[CUSTOMER_COOKIE];
  const access = await findCustomerAccess(typeof token === 'string' ? token : undefined, table._id);
  if (!access) throw new HttpError(401, 'Ingresá el PIN de la mesa para usar esta opción');

  req.customer = {
    establishmentId: access.establishmentId,
    tableId: access.tableId,
    tableSessionId: access.tableSessionId,
  };
  next();
};
