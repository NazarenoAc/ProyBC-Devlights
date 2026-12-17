import { model, Schema, type InferSchemaType } from 'mongoose';

import { PRODUCT_CURRENCY } from '../products/product.model.js';

export const CONSUMPTION_STATUSES = ['ACTIVE', 'VOIDED'] as const;
export type ConsumptionStatus = (typeof CONSUMPTION_STATUSES)[number];

export const MAX_QUANTITY = 999;

const safeInteger = { validator: Number.isSafeInteger, message: 'Tiene que ser un número entero' };

// One line of what a table consumed, loaded by the staff. It is never deleted: it gets voided.
const consumptionSchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    tableSessionId: { type: Schema.Types.ObjectId, ref: 'TableSession', required: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    // Name and price at the moment of loading: later changes in the menu do not touch old lines.
    productNameSnapshot: { type: String, required: true, maxlength: 80 },
    unitPriceMinor: { type: Number, required: true, min: 0, max: 1_000_000_000, validate: safeInteger },
    currency: { type: String, required: true, enum: [PRODUCT_CURRENCY], default: PRODUCT_CURRENCY },
    quantity: { type: Number, required: true, min: 1, max: MAX_QUANTITY, validate: safeInteger },
    note: { type: String, trim: true, maxlength: 200, default: null },
    status: { type: String, required: true, enum: CONSUMPTION_STATUSES, default: 'ACTIVE' },
    // Sent by the client in the Idempotency-Key header, so a retry does not load the line twice.
    idempotencyKey: { type: String, required: true, maxlength: 100 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    voidedAt: { type: Date, default: null },
    voidedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    voidReason: { type: String, trim: true, maxlength: 200, default: null },
  },
  { timestamps: true },
);

// The same key cannot create two lines in one session.
consumptionSchema.index({ establishmentId: 1, tableSessionId: 1, idempotencyKey: 1 }, { unique: true });
// The lines and the bill of one session, in the order they were loaded.
consumptionSchema.index({ establishmentId: 1, tableSessionId: 1, status: 1, createdAt: 1 });

export type Consumption = InferSchemaType<typeof consumptionSchema>;

export const ConsumptionModel = model('Consumption', consumptionSchema);
