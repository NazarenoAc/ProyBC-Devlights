import { Types } from 'mongoose';
import type { Socket } from 'socket.io';

import { SESSION_COOKIE, verifySessionToken } from '../modules/auth/auth.token.js';
import { EstablishmentModel } from '../modules/establishments/establishment.model.js';
import { CUSTOMER_COOKIE, findCustomerAccess, findPublicTable } from '../modules/table-sessions/customer-access.service.js';
import { UserModel } from '../modules/users/user.model.js';

// Who is behind a connection. The server fills this in from the cookies; the browser never says
// which room it wants.
export type SocketIdentity =
  | { kind: 'staff'; userId: string; establishmentId: string }
  | { kind: 'customer'; tableSessionId: string; expiresAt: Date };

function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  for (const part of (header ?? '').split(';')) {
    const index = part.indexOf('=');
    if (index < 1) continue;
    const name = part.slice(0, index).trim();
    try {
      cookies[name] = decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      // A cookie that cannot be decoded is simply ignored.
    }
  }
  return cookies;
}

// Same checks as the authenticate middleware (keep them in sync): valid token, the user and the
// establishment still active, and the session not closed by a password change or a deactivation.
async function identifyStaff(cookies: Record<string, string>): Promise<SocketIdentity | null> {
  const token = cookies[SESSION_COOKIE];
  const verified = token ? await verifySessionToken(token) : null;
  if (!verified || !Types.ObjectId.isValid(verified.userId)) return null;

  const user = await UserModel.findById(verified.userId).select('establishmentId isActive sessionsValidFrom');
  if (!user?.isActive) return null;
  const revoked =
    user.sessionsValidFrom && verified.issuedAt < Math.floor(user.sessionsValidFrom.getTime() / 1000);
  if (revoked) return null;
  const establishmentActive = await EstablishmentModel.exists({ _id: user.establishmentId, isActive: true });
  if (!establishmentActive) return null;
  return { kind: 'staff', userId: user._id.toString(), establishmentId: user.establishmentId.toString() };
}

// Same checks as authenticateCustomerSession: the QR must be in service and the credential valid,
// from that table, with its session still open.
async function identifyCustomer(cookies: Record<string, string>, qrToken: unknown): Promise<SocketIdentity | null> {
  if (typeof qrToken !== 'string' || qrToken.length === 0 || qrToken.length > 64) return null;
  const table = await findPublicTable(qrToken);
  const access = await findCustomerAccess(cookies[CUSTOMER_COOKIE], table._id);
  if (!access) return null;
  return { kind: 'customer', tableSessionId: access.tableSessionId.toString(), expiresAt: access.expiresAt };
}

// Socket.IO middleware. Any failure answers the same generic error.
export async function authenticateSocket(socket: Socket, next: (err?: Error) => void): Promise<void> {
  try {
    const auth = socket.handshake.auth as { role?: unknown; qrToken?: unknown };
    const cookies = parseCookies(socket.handshake.headers.cookie);

    let identity: SocketIdentity | null = null;
    if (auth.role === 'staff') identity = await identifyStaff(cookies);
    else if (auth.role === 'customer') identity = await identifyCustomer(cookies, auth.qrToken);

    if (!identity) {
      next(new Error('unauthorized'));
      return;
    }
    socket.data.identity = identity;
    next();
  } catch {
    next(new Error('unauthorized'));
  }
}
