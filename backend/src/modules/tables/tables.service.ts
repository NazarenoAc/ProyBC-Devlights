import { randomUUID } from 'node:crypto';

import type { QueryFilter, Types } from 'mongoose';
import QRCode from 'qrcode';

import { HttpError } from '../../errors/http-error.js';
import { recordAudit } from '../audit/audit.service.js';
import { TableModel, type Table, type TableStatus } from './table.model.js';
import type { CreateTableInput, ListTablesQuery, QrFormat, UpdateTableInput } from './tables.validation.js';

type Auth = Express.Request['auth'];

// Base URL embedded in the printed QR. It must be reachable from a phone, never localhost.
function publicAppUrl(): string {
  const base = process.env.PUBLIC_APP_URL;
  if (!base) throw new HttpError(500, 'Falta configurar PUBLIC_APP_URL');
  return base.replace(/\/+$/, '');
}

export function toTableDto(table: Table & { _id: Types.ObjectId; createdAt?: Date }) {
  // Occupancy is derived from an active session, which arrives with the session step.
  const status: TableStatus = table.isActive ? 'AVAILABLE' : 'INACTIVE';
  return {
    id: table._id.toString(),
    number: table.number,
    name: table.name ?? null,
    capacity: table.capacity,
    sector: table.sector ?? null,
    status,
    isActive: table.isActive,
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

  if (sector) filter.sector = sector;

  if (status === 'AVAILABLE') {
    filter.isActive = true;
  } else if (status === 'INACTIVE') {
    filter.isActive = false;
  } else if (status === 'OCCUPIED') {
    // There are no table sessions yet, so no table can be occupied.
    return { items: [], total: 0, page, limit };
  }

  if (search) {
    const escaped = escapeRegExp(search);
    const conditions: QueryFilter<Table>[] = [{ name: { $regex: escaped, $options: 'i' } }];
    if (/^\d+$/.test(search)) conditions.push({ number: Number(search) });
    filter.$or = conditions;
  }

  const [tables, total] = await Promise.all([
    TableModel.find(filter)
      .sort({ number: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    TableModel.countDocuments(filter),
  ]);

  return { items: tables.map(toTableDto), total, page, limit };
}

// Filtering by establishmentId: a table from another establishment answers 404, as if it did not exist.
export async function getTable(auth: Auth, tableId: string) {
  const table = await TableModel.findOne({
    _id: tableId,
    establishmentId: auth.establishmentId,
    archivedAt: null,
  });
  if (!table) throw new HttpError(404, 'Mesa no encontrada');
  return toTableDto(table);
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
    return toTableDto(table);
  } catch (err) {
    if (isDuplicateKey(err)) throw new HttpError(409, 'Ya existe una mesa con ese número');
    throw err;
  }
}

export async function updateTable(auth: Auth, tableId: string, input: UpdateTableInput) {
  try {
    const table = await TableModel.findOneAndUpdate(
      { _id: tableId, establishmentId: auth.establishmentId, archivedAt: null },
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    if (!table) throw new HttpError(404, 'Mesa no encontrada');

    await recordAudit({
      establishmentId: auth.establishmentId,
      actorType: 'USER',
      actorId: auth.userId,
      action: 'table.updated',
      resourceType: 'table',
      resourceId: table._id,
      metadata: { fields: Object.keys(input) },
    });
    return toTableDto(table);
  } catch (err) {
    if (isDuplicateKey(err)) throw new HttpError(409, 'Ya existe una mesa con ese número');
    throw err;
  }
}

// Logical deletion: the table keeps its history but leaves normal operation.
export async function archiveTable(auth: Auth, tableId: string) {
  const table = await TableModel.findOneAndUpdate(
    { _id: tableId, establishmentId: auth.establishmentId, archivedAt: null },
    { $set: { archivedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!table) throw new HttpError(404, 'Mesa no encontrada');

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'table.archived',
    resourceType: 'table',
    resourceId: table._id,
    metadata: { number: table.number },
  });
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

// A new token invalidates the previous printed QR. Regeneration is blocked while the table is
// occupied (added together with the session step).
export async function regenerateTableQr(auth: Auth, tableId: string) {
  const table = await TableModel.findOneAndUpdate(
    { _id: tableId, establishmentId: auth.establishmentId, archivedAt: null },
    { $set: { qrToken: randomUUID() } },
    { returnDocument: 'after' },
  );
  if (!table) throw new HttpError(404, 'Mesa no encontrada');

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'table.qr_regenerated',
    resourceType: 'table',
    resourceId: table._id,
    metadata: { number: table.number },
  });
  return toTableDto(table);
}
