import { model, Schema, type InferSchemaType } from 'mongoose';

export const TABLE_SESSION_STATUSES = ['ACTIVE', 'CLOSED'] as const;
export type TableSessionStatus = (typeof TABLE_SESSION_STATUSES)[number];

// QR: a customer opened it with the PIN. STAFF: the cashier occupied the table by hand.
export const OPENING_SOURCES = ['QR', 'STAFF'] as const;
export type OpeningSource = (typeof OPENING_SOURCES)[number];

// The time a group spends at a table. A table is OCCUPIED while it has an ACTIVE session.
const tableSessionSchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    tableId: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    status: { type: String, required: true, enum: TABLE_SESSION_STATUSES, default: 'ACTIVE' },
    openedAt: { type: Date, required: true, default: Date.now },
    // null when a customer opened it with the PIN.
    openedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    openingSource: { type: String, required: true, enum: OPENING_SOURCES },
    closedAt: { type: Date, default: null },
    closedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    guestCount: { type: Number, min: 1, max: 100, default: null },
  },
  { timestamps: true },
);

// At most one ACTIVE session per table: the last barrier against opening it twice at the same time.
// Also used to find the active session of a table and to count occupied tables.
tableSessionSchema.index(
  { establishmentId: 1, tableId: 1 },
  { unique: true, partialFilterExpression: { status: 'ACTIVE' } },
);
// Session history of a table, newest first.
tableSessionSchema.index({ establishmentId: 1, tableId: 1, openedAt: -1 });

export type TableSession = InferSchemaType<typeof tableSessionSchema>;

export const TableSessionModel = model('TableSession', tableSessionSchema);
