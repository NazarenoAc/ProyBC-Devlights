import type { Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { ConsumptionModel } from '../consumptions/consumption.model.js';
import { TableSessionModel } from '../table-sessions/table-session.model.js';

// The bill is always calculated from the active lines: no total is stored.
export async function getBill(establishmentId: Types.ObjectId, tableSessionId: Types.ObjectId | string) {
  const tableSession = await TableSessionModel.findOne({ _id: tableSessionId, establishmentId }).select('guestCount');
  if (!tableSession) throw new HttpError(404, 'Sesión no encontrada');

  const lines = await ConsumptionModel.find({
    establishmentId,
    tableSessionId: tableSession._id,
    status: 'ACTIVE',
  }).sort({ createdAt: 1, _id: 1 });

  // Only what the customer may see: no staff ids or internal notes.
  const items = lines.map((line) => ({
    id: line._id.toString(),
    name: line.productNameSnapshot,
    quantity: line.quantity,
    unitPriceMinor: line.unitPriceMinor,
    subtotalMinor: line.unitPriceMinor * line.quantity,
  }));
  const totalMinor = items.reduce((total, item) => total + item.subtotalMinor, 0);
  if (!Number.isSafeInteger(totalMinor)) throw new Error('El total excede el máximo permitido');

  return { items, totalMinor, currency: 'ARS', guestCount: tableSession.guestCount ?? null };
}
