import { model, Schema, type InferSchemaType } from 'mongoose';

// CALL_WAITER: the table asks for the waiter. REQUEST_BILL: the table asks for the bill.
export const SERVICE_REQUEST_TYPES = ['CALL_WAITER', 'REQUEST_BILL'] as const;
export type ServiceRequestType = (typeof SERVICE_REQUEST_TYPES)[number];

// PENDING -> IN_PROGRESS -> RESOLVED, or CANCELLED from PENDING / IN_PROGRESS. Finished ones never reopen.
export const SERVICE_REQUEST_STATUSES = ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'] as const;
export type ServiceRequestStatus = (typeof SERVICE_REQUEST_STATUSES)[number];

// A table asking for attention. The cashier tells the waiter in person and records the result here.
const serviceRequestSchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    tableId: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    tableSessionId: { type: Schema.Types.ObjectId, ref: 'TableSession', required: true },
    type: { type: String, required: true, enum: SERVICE_REQUEST_TYPES },
    status: { type: String, required: true, enum: SERVICE_REQUEST_STATUSES, default: 'PENDING' },
    // True only while PENDING or IN_PROGRESS. Always changed together with status.
    isOpen: { type: Boolean, required: true, default: true },
    requestedAt: { type: Date, required: true, default: Date.now },
    acceptedAt: { type: Date, default: null },
    acceptedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    cancellationReason: { type: String, trim: true, maxlength: 200, default: null },
  },
  { timestamps: true },
);

// One open request per session and type: the last barrier against two devices asking at the same
// time. Also finds the open request of a session when a customer presses the button again.
serviceRequestSchema.index(
  { establishmentId: 1, tableSessionId: 1, type: 1 },
  { unique: true, partialFilterExpression: { isOpen: true } },
);
// The cashier's list: open requests of the establishment, oldest first.
serviceRequestSchema.index({ establishmentId: 1, isOpen: 1, requestedAt: 1 });
// History of the establishment, newest first.
serviceRequestSchema.index({ establishmentId: 1, requestedAt: -1 });
// What this session asked so far (the customer's current state).
serviceRequestSchema.index({ tableSessionId: 1, requestedAt: -1 });

export type ServiceRequest = InferSchemaType<typeof serviceRequestSchema>;

export const ServiceRequestModel = model('ServiceRequest', serviceRequestSchema);
