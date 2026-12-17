import type { ClientSession, Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { emitToSession, emitToStaff } from '../../sockets/index.js';
import { withTableLock } from '../../utils/with-table-lock.js';
import { recordAudit } from '../audit/audit.service.js';
import { ProductModel } from '../products/product.model.js';
import { TableSessionModel } from '../table-sessions/table-session.model.js';
import { ConsumptionModel, type Consumption } from './consumption.model.js';
import type { CreateConsumptionInput } from './consumptions.validation.js';

type Auth = Express.Request['auth'];
type ConsumptionDoc = Consumption & { _id: Types.ObjectId; createdAt?: Date };

export function toConsumptionDto(line: ConsumptionDoc) {
  return {
    id: line._id.toString(),
    productId: line.productId.toString(),
    name: line.productNameSnapshot,
    unitPriceMinor: line.unitPriceMinor,
    quantity: line.quantity,
    subtotalMinor: line.unitPriceMinor * line.quantity,
    note: line.note ?? null,
    status: line.status,
    voidReason: line.voidReason ?? null,
    voidedAt: line.voidedAt?.toISOString() ?? null,
    createdAt: line.createdAt?.toISOString() ?? null,
  };
}

async function findSession(auth: Auth, sessionId: string) {
  const found = await TableSessionModel.findOne({ _id: sessionId, establishmentId: auth.establishmentId }).select(
    'tableId',
  );
  if (!found) throw new HttpError(404, 'Sesión no encontrada');
  return found;
}

async function assertOpen(sessionId: Types.ObjectId, session: ClientSession): Promise<void> {
  const open = await TableSessionModel.exists({ _id: sessionId, status: 'ACTIVE' }).session(session);
  if (!open) throw new HttpError(409, 'La mesa ya fue liberada: no se pueden cambiar sus consumos');
}

// Only says that something changed; each screen asks for the bill again.
function announce(auth: Auth, sessionId: Types.ObjectId): void {
  const data = { tableSessionId: sessionId.toString() };
  emitToStaff(auth.establishmentId, 'bill:updated', data);
  emitToSession(sessionId, 'bill:updated', data);
}

export async function listConsumptions(auth: Auth, sessionId: string) {
  const found = await findSession(auth, sessionId);
  const lines = await ConsumptionModel.find({
    establishmentId: auth.establishmentId,
    tableSessionId: found._id,
  }).sort({ createdAt: 1, _id: 1 });
  return { items: lines.map(toConsumptionDto) };
}

export async function createConsumption(auth: Auth, sessionId: string, key: string, input: CreateConsumptionInput) {
  const found = await findSession(auth, sessionId);

  const result = await withTableLock(
    { establishmentId: auth.establishmentId, tableId: found.tableId },
    async (table, session) => {
      // A retry of a request already saved answers the same line, even if the table was freed since.
      const existing = await ConsumptionModel.findOne({
        establishmentId: auth.establishmentId,
        tableSessionId: found._id,
        idempotencyKey: key,
      }).session(session);
      if (existing) {
        if (existing.productId.toString() !== input.productId || existing.quantity !== input.quantity) {
          throw new HttpError(409, 'Esa clave ya se usó para otro consumo');
        }
        return { line: existing, created: false };
      }
      await assertOpen(found._id, session);

      const product = await ProductModel.findOne({
        _id: input.productId,
        establishmentId: auth.establishmentId,
        archivedAt: null,
      }).session(session);
      if (!product) throw new HttpError(404, 'Producto no encontrado');

      const [line] = await ConsumptionModel.create(
        [
          {
            establishmentId: auth.establishmentId,
            tableSessionId: found._id,
            productId: product._id,
            productNameSnapshot: product.name,
            unitPriceMinor: product.priceMinor,
            quantity: input.quantity,
            note: input.note ?? null,
            idempotencyKey: key,
            createdBy: auth.userId,
          },
        ],
        { session },
      );
      if (!line) throw new Error('No se pudo guardar el consumo');

      await recordAudit(
        {
          establishmentId: auth.establishmentId,
          actorType: 'USER',
          actorId: auth.userId,
          action: 'consumption.created',
          resourceType: 'consumption',
          resourceId: line._id,
          metadata: { tableNumber: table.number, quantity: line.quantity },
        },
        session,
      );
      return { line, created: true };
    },
  );

  if (result.created) announce(auth, found._id);
  return { line: toConsumptionDto(result.line), created: result.created };
}

// Voids a line. With a new quantity it also creates its replacement, at the ORIGINAL price,
// in the same transaction.
export async function voidConsumption(
  auth: Auth,
  sessionId: string,
  consumptionId: string,
  reason: string,
  newQuantity?: number,
) {
  const found = await findSession(auth, sessionId);

  const result = await withTableLock(
    { establishmentId: auth.establishmentId, tableId: found.tableId },
    async (table, session) => {
      await assertOpen(found._id, session);
      const filter = { _id: consumptionId, establishmentId: auth.establishmentId, tableSessionId: found._id };

      const voided = await ConsumptionModel.findOneAndUpdate(
        { ...filter, status: 'ACTIVE' },
        { $set: { status: 'VOIDED', voidedAt: new Date(), voidedBy: auth.userId, voidReason: reason } },
        { session, returnDocument: 'after' },
      );
      if (!voided) {
        const exists = await ConsumptionModel.exists(filter).session(session);
        if (!exists) throw new HttpError(404, 'Consumo no encontrado');
        throw new HttpError(409, 'Ese consumo ya estaba anulado');
      }

      let replacement = null;
      if (newQuantity !== undefined) {
        const [line] = await ConsumptionModel.create(
          [
            {
              establishmentId: auth.establishmentId,
              tableSessionId: found._id,
              productId: voided.productId,
              productNameSnapshot: voided.productNameSnapshot,
              unitPriceMinor: voided.unitPriceMinor,
              quantity: newQuantity,
              note: voided.note ?? null,
              idempotencyKey: `correction:${voided._id.toString()}`,
              createdBy: auth.userId,
            },
          ],
          { session },
        );
        replacement = line ?? null;
      }

      await recordAudit(
        {
          establishmentId: auth.establishmentId,
          actorType: 'USER',
          actorId: auth.userId,
          action: newQuantity === undefined ? 'consumption.voided' : 'consumption.corrected',
          resourceType: 'consumption',
          resourceId: voided._id,
          metadata: { tableNumber: table.number },
        },
        session,
      );
      return replacement ?? voided;
    },
  );

  announce(auth, found._id);
  return toConsumptionDto(result);
}
