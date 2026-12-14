import mongoose, { type ClientSession, type HydratedDocument, type Types } from 'mongoose';

import { HttpError } from '../errors/http-error.js';
import { TableModel, type Table } from '../modules/tables/table.model.js';

interface TableLockTarget {
  establishmentId: Types.ObjectId;
  tableId: Types.ObjectId | string;
}

const MAX_ATTEMPTS = 8;

function hasErrorLabel(err: unknown, label: string): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'hasErrorLabel' in err &&
    typeof err.hasErrorLabel === 'function' &&
    err.hasErrorLabel(label) === true
  );
}

// Short random pause before retrying, so two clashing operations do not clash again.
function pause(attempt: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, attempt * 50 + Math.random() * 100));
}

// Runs `work` inside a transaction that first adds 1 to the table's operationVersion.
// Two operations on the same table at the same time cannot both write that field, so one of them
// waits and retries a few times; if it still clashes, it answers 409. Every change to a table and
// its sessions, requests or consumptions must go through here and pass `session` to every query.
// The table must belong to the establishment and not be archived (otherwise 404).
export async function withTableLock<T>(
  target: TableLockTarget,
  work: (table: HydratedDocument<Table>, session: ClientSession) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const session = await mongoose.startSession();
    try {
      session.startTransaction();

      const table = await TableModel.findOneAndUpdate(
        { _id: target.tableId, establishmentId: target.establishmentId, archivedAt: null },
        { $inc: { operationVersion: 1 } },
        { session, returnDocument: 'after' },
      );
      if (!table) throw new HttpError(404, 'Mesa no encontrada');

      const result = await work(table, session);
      await commit(session);
      return result;
    } catch (err) {
      // Undo everything; if the transaction is already over there is nothing to undo.
      if (session.inTransaction()) await session.abortTransaction().catch(() => undefined);
      if (!hasErrorLabel(err, 'TransientTransactionError')) throw err;
      if (attempt >= MAX_ATTEMPTS) {
        throw new HttpError(409, 'La mesa se está modificando en este momento. Probá de nuevo.');
      }
      await pause(attempt);
    } finally {
      await session.endSession();
    }
  }
}

// If the database could not confirm the commit, asking again is safe: it is never applied twice.
async function commit(session: ClientSession): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await session.commitTransaction();
      return;
    } catch (err) {
      if (!hasErrorLabel(err, 'UnknownTransactionCommitResult') || attempt >= MAX_ATTEMPTS) throw err;
    }
  }
}
