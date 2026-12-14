import { model, Schema, type InferSchemaType } from 'mongoose';

// ACTIVE: the PIN can still be used (if it has not expired). REVOKED: replaced by a new PIN or
// the session was closed. LOCKED: too many wrong attempts.
export const ADMISSION_STATES = ['ACTIVE', 'REVOKED', 'LOCKED'] as const;
export type AdmissionState = (typeof ADMISSION_STATES)[number];

// An arrival prepared by the cashier: the PIN the customers type to open the session or join it.
const tableAdmissionSchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    tableId: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    // Set when the first valid PIN opens the session, or when the PIN is issued for an open one.
    tableSessionId: { type: Schema.Types.ObjectId, ref: 'TableSession', default: null },
    // HMAC of the PIN with a server secret. The PIN itself is never stored or logged.
    pinDigest: { type: String, required: true, select: false },
    // Always checked when the PIN is used; the TTL deletion below is only cleanup.
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, required: true, default: 0, min: 0 },
    state: { type: String, required: true, enum: ADMISSION_STATES, default: 'ACTIVE' },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

// At most one usable PIN per table. Issuing a new one revokes the previous one.
tableAdmissionSchema.index(
  { establishmentId: 1, tableId: 1 },
  { unique: true, partialFilterExpression: { state: 'ACTIVE' } },
);
// Old PINs are deleted one day after they expire.
tableAdmissionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

export type TableAdmission = InferSchemaType<typeof tableAdmissionSchema>;

export const TableAdmissionModel = model('TableAdmission', tableAdmissionSchema);
