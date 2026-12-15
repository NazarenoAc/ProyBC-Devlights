import type { ClientSession, Types } from 'mongoose';

import { AuditEventModel, type ACTOR_TYPES } from './audit.model.js';

interface AuditInput {
  establishmentId: Types.ObjectId;
  actorType: (typeof ACTOR_TYPES)[number];
  actorId?: Types.ObjectId | null;
  // For example 'table.created', 'table-session.opened', 'consumption.voided'.
  action: string;
  resourceType: string;
  resourceId?: Types.ObjectId | null;
  // Extra data that is safe to keep. Never passwords, PINs, tokens or cookies.
  metadata?: Record<string, unknown>;
}

// Records an important action. Pass the session when it happens inside a transaction.
export async function recordAudit(input: AuditInput, session?: ClientSession): Promise<void> {
  await new AuditEventModel(input).save(session ? { session } : undefined);
}
