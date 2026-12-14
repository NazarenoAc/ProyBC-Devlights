import { model, Schema, type InferSchemaType } from 'mongoose';

// The credential of a customer who joined a session with the PIN. The random token travels in an
// HttpOnly cookie; only its hash is stored here.
const customerAccessSchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    tableId: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    tableSessionId: { type: Schema.Types.ObjectId, ref: 'TableSession', required: true },
    tokenHash: { type: String, required: true, select: false },
    // Always checked on each request; the TTL deletion below is only cleanup.
    expiresAt: { type: Date, required: true },
    // Set when the session is closed.
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Each request finds its credential by the hash of the cookie token.
customerAccessSchema.index({ tokenHash: 1 }, { unique: true });
// Closing a session revokes all the credentials of that session.
customerAccessSchema.index({ tableSessionId: 1 });
// Expired credentials are deleted by MongoDB.
customerAccessSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type CustomerAccess = InferSchemaType<typeof customerAccessSchema>;

export const CustomerAccessModel = model('CustomerAccess', customerAccessSchema);
