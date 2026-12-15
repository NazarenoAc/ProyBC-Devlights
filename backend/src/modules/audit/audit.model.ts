import { model, Schema } from 'mongoose';

export const ACTOR_TYPES = ['USER', 'CUSTOMER', 'SYSTEM'] as const;

// Who did what and when. Never store passwords, PINs, tokens or cookies here.
const auditEventSchema = new Schema(
  {
    establishmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Establishment',
      required: true,
    },
    actorType: { type: String, required: true, enum: ACTOR_TYPES },
    actorId: { type: Schema.Types.ObjectId, default: null },
    action: { type: String, required: true, maxlength: 80 },
    resourceType: { type: String, required: true, maxlength: 40 },
    resourceId: { type: Schema.Types.ObjectId, default: null },
    metadata: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// For the recent activity of one establishment, newest first.
auditEventSchema.index({ establishmentId: 1, createdAt: -1 });

export const AuditEventModel = model('AuditEvent', auditEventSchema);
