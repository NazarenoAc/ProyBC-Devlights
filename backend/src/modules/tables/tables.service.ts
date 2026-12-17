import { randomUUID } from 'node:crypto';

import type { QueryFilter, Types } from 'mongoose';
import QRCode from 'qrcode';

import { HttpError } from '../../errors/http-error.js';
import { emitToStaff } from '../../sockets/index.js';
import { withTableLock } from '../../utils/with-table-lock.js';
import { recordAudit } from '../audit/audit.service.js';
import { TableAdmissionModel } from '../table-sessions/table-admission.model.js';
import { TableSessionModel, type OpeningSource } from '../table-sessions/table-session.model.js';
import { TableModel, type Table, type TableStatus } from './table.model.js';
import type { CreateTableInput, ListTablesQuery, QrFormat, UpdateTableInput } from './tables.validation.js';

type Auth = Express.Request['auth'];

// Only the data of the active session that the panel needs to show and operate the table.
// No staff ids or other private fields.
export type ActiveSessionSummary = {
  id: string;
  openedAt: string;
  guestCount: number | null;
  openingSource: OpeningSource;
};

type ActiveSessionDoc = {
  _id: Types.ObjectId;
  openedAt: Date;
  guestCount?: number | null;
  openingSource: OpeningSource;
};

const ACTIVE_SESSION_FIELDS = 'openedAt guestCount openingSource';

function toActiveSessionSummary(session: ActiveSessionDoc | null): ActiveSessionSummary | null {
  if (!session) return null;
  return {
    id: session._id.toString(),
    openedAt: session.openedAt.toISOString(),
    guestCount: session.guestCount ?? null,
    openingSource: session.openingSource,
  };
}

// Base URL embedded in the printed QR. It must be reachable from a phone, never localhost.
function publicAppUrl(): string {
  const base = process.env.PUBLIC_APP_URL;
  if (!base) throw new HttpError(500, 'Falta configurar PUBLIC_APP_URL');
  return base.replace(/\/+$/, '');
}

// Occupancy is derived from the active session: a disabled table is INACTIVE, an enabled table
// with an active session is OCCUPIED and any other enabled table is AVAILABLE.
export function toTableDto(
  table: Table & { _id: Types.ObjectId; createdAt?: Date },
  activeSession: ActiveSessionSummary | null = null,
) {
  const status: TableStatus = !table.isActive ? 'INACTIVE' : activeSession ? 'OCCUPIED' : 'AVAILABLE';
  return {
    id: table._id.toString(),
    number: table.number,
    name: table.name ?? null,
    capacity: table.capacity,
    sector: table.sector ?? null,
    status,
    isActive: table.isActive,
    activeSession,
    qrToken: table.qrToken,
    qrUrl: `${publicAppUrl()}/t/${table.qrToken}`,
    createdAt: table.createdAt?.toISOString() ?? null,
  };
}

function isDuplicateKey(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === 11000;
}

// Search is user input used as a regular expression, so it must be escaped.
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listTables(auth: Auth, query: ListTablesQuery) {
  const { page, limit, sector, status, search } = query;
  const filter: QueryFilter<Table> = { establishmentId: auth.establishmentId, archivedAt: null };

  // There is at most one ACTIVE session per table (unique partial index), so this list is bounded
  // by the number of tables of the establishment and serves both the status filter and the DTO.
  const activeSessions = await TableSessionModel.find({
    establishmentId: auth.establishmentId,
    status: 'ACTIVE',
  }).select(`tableId ${ACTIVE_SESSION_FIELDS}`);
  const activeByTable = new Map(
    activeSessions.map((session) => [session.tableId.toString(), toActiveSessionSummary(session)]),
  );
  const activeTableIds = activeSessions.map((session) => session.tableId);

  if (sector) filter.sector = sector;

  if (status === 'AVAILABLE') {
    filter.isActive = true;
    filter._id = { $nin: activeTableIds };
  } else if (status === 'OCCUPIED') {
    filter.isActive = true;
    filter._id = { $in: activeTableIds };
  } else if (status === 'INACTIVE') {
    filter.isActive = false;
  }

  if (search) {
    const escaped = escapeRegExp(search);
    const conditions: QueryFilter<Table>[] = [{ name: { $regex: escaped, $options: 'i' } }];
    if (/^\d+$/.test(search)) conditions.push({ number: Number(search) });
    filter.$or = conditions;
  }

  if (status === 'OCCUPIED' && activeTableIds.length === 0) {
    return { items: [], total: 0, page, limit };
  }

  const [tables, total] = await Promise.all([
    TableModel.find(filter)
      .sort({ number: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    TableModel.countDocuments(filter),
  ]);

  return {
    items: tables.map((table) => toTableDto(table, activeByTable.get(table._id.toString()) ?? null)),
    total,
    page,
    limit,
  };
}

// Filtering by establishmentId: a table from another establishment answers 404, as if it did not exist.
export async function getTable(auth: Auth, tableId: string) {
  const [table, active] = await Promise.all([
    TableModel.findOne({
      _id: tableId,
      establishmentId: auth.establishmentId,
      archivedAt: null,
    }),
    TableSessionModel.findOne({
      establishmentId: auth.establishmentId,
      tableId,
      status: 'ACTIVE',
    }).select(ACTIVE_SESSION_FIELDS),
  ]);
  if (!table) throw new HttpError(404, 'Mesa no encontrada');
  return toTableDto(table, toActiveSessionSummary(active));
}

export async function createTable(auth: Auth, input: CreateTableInput) {
  try {
    const table = await new TableModel({
      establishmentId: auth.establishmentId,
      ...input,
    }).save();

    await recordAudit({
      establishmentId: auth.establishmentId,
      actorType: 'USER',
      actorId: auth.userId,
      action: 'table.created',
      resourceType: 'table',
      resourceId: table._id,
      metadata: { number: table.number },
    });
    emitToStaff(auth.establishmentId, 'table:updated', { tableId: table._id.toString() });
    return toTableDto(table);
  } catch (err) {
    if (isDuplicateKey(err)) throw new HttpError(409, 'Ya existe una mesa con ese número');
    throw err;
  }
}

export async function updateTable(auth: Auth, tableId: string, input: UpdateTableInput) {
  try {
    const dto = await withTableLock({ establishmentId: auth.establishmentId, tableId }, async (table, session) => {
      const active = await TableSessionModel.findOne({
        establishmentId: auth.establishmentId,
        tableId: table._id,
        status: 'ACTIVE',
      })
        .select(ACTIVE_SESSION_FIELDS)
        .session(session);

      // Editing name, capacity, sector or number is allowed while occupied; disabling is not.
      if (input.isActive === false && active) {
        throw new HttpError(409, 'No se puede desactivar una mesa ocupada. Primero liberá la mesa.');
      }

      table.set(input);
      await table.save({ session });

      // A disabled table cannot receive customers with a PIN issued before.
      if (input.isActive === false) {
        await TableAdmissionModel.updateMany(
          { establishmentId: auth.establishmentId, tableId: table._id, state: 'ACTIVE' },
          { $set: { state: 'REVOKED' } },
          { session },
        );
      }

      await recordAudit(
        {
          establishmentId: auth.establishmentId,
          actorType: 'USER',
          actorId: auth.userId,
          action: 'table.updated',
          resourceType: 'table',
          resourceId: table._id,
          metadata: { fields: Object.keys(input) },
        },
        session,
      );
      return toTableDto(table, toActiveSessionSummary(active));
    });
    emitToStaff(auth.establishmentId, 'table:updated', { tableId: dto.id });
    return dto;
  } catch (err) {
    if (isDuplicateKey(err)) throw new HttpError(409, 'Ya existe una mesa con ese número');
    throw err;
  }
}

// Logical deletion: the table keeps its history but leaves normal operation.
export async function archiveTable(auth: Auth, tableId: string) {
  await withTableLock({ establishmentId: auth.establishmentId, tableId }, async (table, session) => {
    const active = await TableSessionModel.exists({
      establishmentId: auth.establishmentId,
      tableId: table._id,
      status: 'ACTIVE',
    }).session(session);
    if (active) throw new HttpError(409, 'No se puede archivar una mesa ocupada. Primero liberá la mesa.');

    table.archivedAt = new Date();
    await table.save({ session });

    // Pending arrivals of an archived table must not stay usable.
    await TableAdmissionModel.updateMany(
      { establishmentId: auth.establishmentId, tableId: table._id, state: 'ACTIVE' },
      { $set: { state: 'REVOKED' } },
      { session },
    );

    await recordAudit(
      {
        establishmentId: auth.establishmentId,
        actorType: 'USER',
        actorId: auth.userId,
        action: 'table.archived',
        resourceType: 'table',
        resourceId: table._id,
        metadata: { number: table.number },
      },
      session,
    );
  });
  emitToStaff(auth.establishmentId, 'table:updated', { tableId });
}

// The QR image is generated on demand and never stored in the database.
export async function getTableQr(auth: Auth, tableId: string, format: QrFormat) {
  const table = await TableModel.findOne({
    _id: tableId,
    establishmentId: auth.establishmentId,
    archivedAt: null,
  }).select('number qrToken');
  if (!table) throw new HttpError(404, 'Mesa no encontrada');

  const qrUrl = `${publicAppUrl()}/t/${table.qrToken}`;

  if (format === 'svg') {
    const svg = await QRCode.toString(qrUrl, { type: 'svg', width: 512, margin: 2 });
    return { format, body: Buffer.from(svg), number: table.number };
  }
  const png = await QRCode.toBuffer(qrUrl, { type: 'png', width: 512, margin: 2 });
  return { format, body: png, number: table.number };
}

// A new token invalidates the previous printed QR and any pending arrival. Regeneration is blocked
// while the table has an active session so a group being served is not interrupted.
export async function regenerateTableQr(auth: Auth, tableId: string) {
  const dto = await withTableLock({ establishmentId: auth.establishmentId, tableId }, async (table, session) => {
    const active = await TableSessionModel.exists({
      establishmentId: auth.establishmentId,
      tableId: table._id,
      status: 'ACTIVE',
    }).session(session);
    if (active) {
      throw new HttpError(409, 'No se puede regenerar el QR de una mesa ocupada. Primero liberá la mesa.');
    }

    table.qrToken = randomUUID();
    await table.save({ session });

    await TableAdmissionModel.updateMany(
      { establishmentId: auth.establishmentId, tableId: table._id, state: 'ACTIVE' },
      { $set: { state: 'REVOKED' } },
      { session },
    );

    await recordAudit(
      {
        establishmentId: auth.establishmentId,
        actorType: 'USER',
        actorId: auth.userId,
        action: 'table.qr_regenerated',
        resourceType: 'table',
        resourceId: table._id,
        metadata: { number: table.number },
      },
      session,
    );
    return toTableDto(table, null);
  });
  emitToStaff(auth.establishmentId, 'table:updated', { tableId: dto.id });
  return dto;
}
