import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import type { CookieOptions } from 'express';
import type { Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { pinDigest } from '../../utils/pin.js';
import { withTableLock } from '../../utils/with-table-lock.js';
import { emitToStaff } from '../../sockets/index.js';
import { recordAudit } from '../audit/audit.service.js';
import { EstablishmentModel } from '../establishments/establishment.model.js';
import { TableModel } from '../tables/table.model.js';
import { CustomerAccessModel } from './customer-access.model.js';
import { TableAdmissionModel } from './table-admission.model.js';
import { TableSessionModel } from './table-session.model.js';

// Customer credential: a random token in an HttpOnly cookie. It only works while its session is open.
export const CUSTOMER_COOKIE = 'gastroos_customer';
const ACCESS_HOURS = 8;
export const customerCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: ACCESS_HOURS * 60 * 60 * 1000,
};

// After the first valid PIN opens the session, the rest of the group can join for this long.
const JOIN_WINDOW_MS = 30 * 60_000;
// Wrong PINs allowed before it is locked and the cashier has to give a new one.
const MAX_PIN_ATTEMPTS = 5;

// Same message as the other public routes: never tell whether the QR exists, is disabled or archived.
const TABLE_NOT_FOUND = 'Mesa no encontrada';

// The token has 256 random bits, so a plain SHA-256 is enough to store it.
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('base64url');
}

function sameDigest(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

// The table behind a QR, only if it and its establishment are in service.
export async function findPublicTable(qrToken: string) {
  const table = await TableModel.findOne({ qrToken, archivedAt: null, isActive: true }).select('establishmentId');
  if (!table) throw new HttpError(404, TABLE_NOT_FOUND);
  const establishmentActive = await EstablishmentModel.exists({ _id: table.establishmentId, isActive: true });
  if (!establishmentActive) throw new HttpError(404, TABLE_NOT_FOUND);
  return table;
}

// The customer's credential for this table, only if it is valid and its session is still open.
// Returns null otherwise. The authenticateCustomerSession middleware (NAZA-17) builds on this.
export async function findCustomerAccess(token: string | undefined, tableId: Types.ObjectId) {
  if (typeof token !== 'string' || token.length === 0 || token.length > 100) return null;
  const access = await CustomerAccessModel.findOne({
    tokenHash: hashToken(token),
    tableId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!access) return null;
  const sessionOpen = await TableSessionModel.exists({ _id: access.tableSessionId, status: 'ACTIVE' });
  return sessionOpen ? access : null;
}

type OpenedSession = { tableSessionId: string; tableId: string };
type JoinResult =
  | {
      ok: true;
      token: string;
      expiresAt: Date;
      // Set only when this PIN opened a new session, to notify the staff after the commit.
      opened?: OpenedSession | undefined;
    }
  | { ok: false; status: number; message: string };

// A customer types the PIN the cashier gave them. The first valid PIN opens the session (the table
// becomes occupied); the rest of the group joins that same session. Each device gets its own
// credential. Wrong attempts are counted and, after a few, the PIN is locked.
export async function joinTable(qrToken: string, pin: string, currentToken: string | undefined) {
  const table = await findPublicTable(qrToken);

  // Typing the PIN again on a device that is already in does not create anything.
  if (await findCustomerAccess(currentToken, table._id)) return { token: null };

  const result = await withTableLock<JoinResult>(
    { establishmentId: table.establishmentId, tableId: table._id },
    async (lockedTable, session) => {
      // It may have been disabled while this request was waiting.
      if (!lockedTable.isActive) return { ok: false, status: 404, message: TABLE_NOT_FOUND };
      const now = new Date();
      const admission = await TableAdmissionModel.findOne({
        establishmentId: lockedTable.establishmentId,
        tableId: lockedTable._id,
        state: 'ACTIVE',
      })
        .select('+pinDigest')
        .session(session);

      if (!admission) {
        return { ok: false, status: 401, message: 'Esta mesa no tiene un PIN habilitado. Pedíselo a la caja.' };
      }
      if (admission.expiresAt <= now) {
        return { ok: false, status: 401, message: 'El PIN venció. Pedile uno nuevo a la caja.' };
      }
      if (!sameDigest(admission.pinDigest, pinDigest(admission._id, pin))) {
        // Saved even though the answer is an error, so the count cannot be reset by retrying.
        admission.attempts += 1;
        if (admission.attempts >= MAX_PIN_ATTEMPTS) admission.state = 'LOCKED';
        await admission.save({ session });
        return admission.state === 'LOCKED'
          ? { ok: false, status: 429, message: 'Demasiados intentos. Pedile un PIN nuevo a la caja.' }
          : { ok: false, status: 401, message: 'PIN incorrecto' };
      }

      let tableSessionId = admission.tableSessionId;
      let opened: OpenedSession | undefined;
      if (!tableSessionId) {
        // First valid PIN: the table becomes occupied. If the cashier occupied it by hand in the
        // meantime, the customer joins that session instead.
        const active = await TableSessionModel.findOne({
          establishmentId: lockedTable.establishmentId,
          tableId: lockedTable._id,
          status: 'ACTIVE',
        })
          .select('_id')
          .session(session);
        if (active) {
          tableSessionId = active._id;
        } else {
          const [created] = await TableSessionModel.create(
            [{ establishmentId: lockedTable.establishmentId, tableId: lockedTable._id, openingSource: 'QR' }],
            { session },
          );
          if (!created) throw new Error('No se pudo crear la sesión');
          tableSessionId = created._id;
          opened = {
            tableSessionId: created._id.toString(),
            tableId: lockedTable._id.toString(),
          };
          await recordAudit(
            {
              establishmentId: lockedTable.establishmentId,
              actorType: 'CUSTOMER',
              action: 'table-session.opened',
              resourceType: 'table-session',
              resourceId: created._id,
              metadata: { tableNumber: lockedTable.number, openingSource: 'QR' },
            },
            session,
          );
        }
        admission.tableSessionId = tableSessionId;
        admission.expiresAt = new Date(now.getTime() + JOIN_WINDOW_MS);
      }
      admission.attempts = 0;
      await admission.save({ session });

      const token = randomBytes(32).toString('base64url');
      const expiresAt = new Date(now.getTime() + ACCESS_HOURS * 60 * 60 * 1000);
      await CustomerAccessModel.create(
        [
          {
            establishmentId: lockedTable.establishmentId,
            tableId: lockedTable._id,
            tableSessionId,
            tokenHash: hashToken(token),
            expiresAt,
          },
        ],
        { session },
      );
      return { ok: true, token, expiresAt, opened };
    },
  );

  if (!result.ok) throw new HttpError(result.status, result.message);
  // After the commit: the cashier's panel switches the table to OCCUPIED right away.
  if (result.opened) emitToStaff(table.establishmentId, 'table-session:opened', result.opened);
  return { token: result.token };
}

// Whether this device can use the private actions of the table (call the waiter, see the bill).
export async function getCustomerSession(qrToken: string, token: string | undefined) {
  const table = await findPublicTable(qrToken);
  const access = await findCustomerAccess(token, table._id);
  return { authorized: access !== null };
}
