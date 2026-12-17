import { Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { generatePin, pinDigest } from '../../utils/pin.js';
import { withTableLock } from '../../utils/with-table-lock.js';
import { disconnectSession, emitToStaff } from '../../sockets/index.js';
import { recordAudit } from '../audit/audit.service.js';
import { announceCancelledRequests, cancelOpenRequestsOfSession } from '../service-requests/service-requests.service.js';
import { TableModel } from '../tables/table.model.js';
import { CustomerAccessModel } from './customer-access.model.js';
import { TableAdmissionModel } from './table-admission.model.js';
import { TableSessionModel, type TableSession } from './table-session.model.js';

type Auth = Express.Request['auth'];

export function toTableSessionDto(session: TableSession & { _id: Types.ObjectId }) {
  return {
    id: session._id.toString(),
    tableId: session.tableId.toString(),
    status: session.status,
    openingSource: session.openingSource,
    openedAt: session.openedAt.toISOString(),
    closedAt: session.closedAt?.toISOString() ?? null,
    guestCount: session.guestCount ?? null,
  };
}

// The cashier occupies a table by hand, for a group that does not use the QR.
export async function openSession(auth: Auth, tableId: string, guestCount: number | undefined) {
  const dto = await withTableLock({ establishmentId: auth.establishmentId, tableId }, async (table, session) => {
    if (!table.isActive) throw new HttpError(409, 'La mesa está desactivada');

    const occupied = await TableSessionModel.exists({
      establishmentId: auth.establishmentId,
      tableId: table._id,
      status: 'ACTIVE',
    }).session(session);
    if (occupied) throw new HttpError(409, 'La mesa ya está ocupada');

    const [created] = await TableSessionModel.create(
      [
        {
          establishmentId: auth.establishmentId,
          tableId: table._id,
          openingSource: 'STAFF',
          openedBy: auth.userId,
          guestCount: guestCount ?? null,
        },
      ],
      { session },
    );
    if (!created) throw new Error('No se pudo crear la sesión');

    // If the cashier had already given a PIN for this table, it now joins this same session.
    await TableAdmissionModel.updateMany(
      { establishmentId: auth.establishmentId, tableId: table._id, state: 'ACTIVE', tableSessionId: null },
      { $set: { tableSessionId: created._id } },
      { session },
    );

    await recordAudit(
      {
        establishmentId: auth.establishmentId,
        actorType: 'USER',
        actorId: auth.userId,
        action: 'table-session.opened',
        resourceType: 'table-session',
        resourceId: created._id,
        metadata: { tableNumber: table.number, openingSource: 'STAFF' },
      },
      session,
    );
    return toTableSessionDto(created);
  });

  emitToStaff(auth.establishmentId, 'table-session:opened', { tableSessionId: dto.id, tableId: dto.tableId });
  return dto;
}

// Frees the table: closes the session, logs out its customers and invalidates the PIN.
// The printed QR keeps working for the next group.
export async function closeSession(auth: Auth, sessionId: string) {
  const found = await TableSessionModel.findOne({ _id: sessionId, establishmentId: auth.establishmentId }).select(
    'tableId',
  );
  if (!found) throw new HttpError(404, 'Sesión no encontrada');

  const { dto, cancelledIds } = await withTableLock({ establishmentId: auth.establishmentId, tableId: found.tableId }, async (table, session) => {
    const now = new Date();
    const closed = await TableSessionModel.findOneAndUpdate(
      { _id: found._id, establishmentId: auth.establishmentId, status: 'ACTIVE' },
      { $set: { status: 'CLOSED', closedAt: now, closedBy: auth.userId } },
      { session, returnDocument: 'after' },
    );
    if (!closed) throw new HttpError(409, 'La sesión ya estaba cerrada');

    await CustomerAccessModel.updateMany(
      { tableSessionId: closed._id, revokedAt: null },
      { $set: { revokedAt: now } },
      { session },
    );
    await TableAdmissionModel.updateMany(
      { establishmentId: auth.establishmentId, tableId: table._id, state: 'ACTIVE' },
      { $set: { state: 'REVOKED' } },
      { session },
    );
    // Whatever the table still had open is cancelled in this same transaction.
    const cancelledIds = await cancelOpenRequestsOfSession(auth, closed._id, session);

    await recordAudit(
      {
        establishmentId: auth.establishmentId,
        actorType: 'USER',
        actorId: auth.userId,
        action: 'table-session.closed',
        resourceType: 'table-session',
        resourceId: closed._id,
        metadata: { tableNumber: table.number },
      },
      session,
    );
    return { dto: toTableSessionDto(closed), cancelledIds };
  });

  // After the commit: tell the cashier's screens and cut the real-time connection of the customers.
  await announceCancelledRequests(auth.establishmentId, cancelledIds);
  emitToStaff(auth.establishmentId, 'table-session:closed', { tableSessionId: dto.id, tableId: dto.tableId });
  disconnectSession(dto.id);
  return dto;
}

// The table must belong to the establishment. Archived tables still show their history.
async function assertTableExists(auth: Auth, tableId: string): Promise<void> {
  const exists = await TableModel.exists({ _id: tableId, establishmentId: auth.establishmentId });
  if (!exists) throw new HttpError(404, 'Mesa no encontrada');
}

// Sessions of a table, newest first.
export async function listSessions(auth: Auth, tableId: string, page: number, limit: number) {
  await assertTableExists(auth, tableId);
  const filter = { establishmentId: auth.establishmentId, tableId };

  const [sessions, total] = await Promise.all([
    TableSessionModel.find(filter)
      .sort({ openedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    TableSessionModel.countDocuments(filter),
  ]);
  return { items: sessions.map(toTableSessionDto), total, page, limit };
}

// The session the table has right now, or null if it is free.
export async function getActiveSession(auth: Auth, tableId: string) {
  await assertTableExists(auth, tableId);
  const active = await TableSessionModel.findOne({
    establishmentId: auth.establishmentId,
    tableId,
    status: 'ACTIVE',
  });
  return { session: active ? toTableSessionDto(active) : null };
}

// How long a new PIN can be used to enter the table.
const PIN_LIFETIME_MS = 10 * 60_000;

// The cashier enables the arrival of a group and tells them the PIN in person. If the table is
// already occupied, the PIN lets more customers join that same session. A new PIN cancels the
// previous one of the table. The PIN is answered only here, once; it is never stored or logged.
export async function issueAdmission(auth: Auth, tableId: string) {
  return withTableLock({ establishmentId: auth.establishmentId, tableId }, async (table, session) => {
    if (!table.isActive) throw new HttpError(409, 'La mesa está desactivada');

    const active = await TableSessionModel.findOne({
      establishmentId: auth.establishmentId,
      tableId: table._id,
      status: 'ACTIVE',
    })
      .select('_id')
      .session(session);

    await TableAdmissionModel.updateMany(
      { establishmentId: auth.establishmentId, tableId: table._id, state: 'ACTIVE' },
      { $set: { state: 'REVOKED' } },
      { session },
    );

    const pin = generatePin();
    const admissionId = new Types.ObjectId();
    const expiresAt = new Date(Date.now() + PIN_LIFETIME_MS);
    await TableAdmissionModel.create(
      [
        {
          _id: admissionId,
          establishmentId: auth.establishmentId,
          tableId: table._id,
          tableSessionId: active?._id ?? null,
          pinDigest: pinDigest(admissionId, pin),
          expiresAt,
          issuedBy: auth.userId,
        },
      ],
      { session },
    );

    await recordAudit(
      {
        establishmentId: auth.establishmentId,
        actorType: 'USER',
        actorId: auth.userId,
        action: 'table-admission.issued',
        resourceType: 'table-admission',
        resourceId: admissionId,
        metadata: { tableNumber: table.number, forOpenSession: active !== null },
      },
      session,
    );
    return {
      pin,
      expiresAt: expiresAt.toISOString(),
      tableSessionId: active?._id.toString() ?? null,
    };
  });
}
