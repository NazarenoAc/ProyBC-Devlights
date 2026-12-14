import { randomUUID } from 'node:crypto';
import { model, Schema, type InferSchemaType } from 'mongoose';

// Operational state of a table. It is never stored: AVAILABLE/INACTIVE come from isActive
// and archivedAt, and OCCUPIED is derived from an active session (added in a later step).
export const TABLE_STATUSES = ['AVAILABLE', 'OCCUPIED', 'INACTIVE'] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];

const tableSchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    number: { type: Number, required: true, min: 1, max: 9999 },
    name: { type: String, trim: true, maxlength: 80, default: null },
    capacity: { type: Number, required: true, min: 1, max: 50 },
    sector: { type: String, trim: true, maxlength: 60, default: null },
    // Public identifier embedded in the QR URL. Regenerating it invalidates the previous QR.
    qrToken: { type: String, required: true, default: () => randomUUID() },
    isActive: { type: Boolean, required: true, default: true },
    // Logical deletion: archived tables are kept for history and never appear in normal operation.
    archivedAt: { type: Date, default: null },
    // Bumped inside every transaction that changes this table, so concurrent operations conflict
    // instead of both succeeding (used by withTableLock from the session step onwards).
    operationVersion: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

// A table number is never reused inside an establishment, not even after archiving.
tableSchema.index({ establishmentId: 1, number: 1 }, { unique: true });
// The QR token is global: it alone must resolve to exactly one table.
tableSchema.index({ qrToken: 1 }, { unique: true });
// Normal operation: tables of one establishment that are not archived, filtered by enabled/disabled.
tableSchema.index({ establishmentId: 1, archivedAt: 1, isActive: 1 });

export type Table = InferSchemaType<typeof tableSchema>;

export const TableModel = model('Table', tableSchema);
