import { AuditEventModel } from '../audit/audit.model.js';
import { TableAdmissionModel } from '../table-sessions/table-admission.model.js';
import { TableSessionModel } from '../table-sessions/table-session.model.js';
import { TableModel } from '../tables/table.model.js';

type Auth = Express.Request['auth'];

// Actions shown in the recent activity list: session openings/closures and attention requests.
export const ACTIVITY_ACTIONS = [
  'table-session.opened',
  'table-session.closed',
  'service-request.created',
  'service-request.accepted',
  'service-request.resolved',
  'service-request.cancelled',
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

type ActivityDoc = {
  _id: { toString(): string };
  action: string;
  actorType: string;
  metadata?: unknown;
  createdAt?: Date;
};

// Only the metadata fields the panel needs, validated by type. Anything else stored in the
// audit event is never returned.
function activityMeta(metadata: unknown): { tableNumber: number | null; requestType: string | null } {
  if (typeof metadata !== 'object' || metadata === null) return { tableNumber: null, requestType: null };
  const data = metadata as Record<string, unknown>;
  const tableNumber = typeof data.tableNumber === 'number' ? data.tableNumber : null;
  const requestType =
    data.type === 'CALL_WAITER' || data.type === 'REQUEST_BILL' ? (data.type as string) : null;
  return { tableNumber, requestType };
}

interface OverviewRow {
  totalTables: number;
  enabledTables: number;
  inactiveTables: number;
  totalCapacity: number;
}

export async function getDashboardOverview(auth: Auth) {
  const now = new Date();

  // One pass over the establishment's non-archived tables, plus the tables with an active session
  // and the tables with a prepared arrival (usable PIN not linked to a session yet).
  const [rows, activeTableIds, pendingAdmissionTableIds] = await Promise.all([
    TableModel.aggregate([
      { $match: { establishmentId: auth.establishmentId, archivedAt: null } },
      {
        $group: {
          _id: null,
          totalTables: { $sum: 1 },
          enabledTables: { $sum: { $cond: ['$isActive', 1, 0] } },
          inactiveTables: { $sum: { $cond: ['$isActive', 0, 1] } },
          // Capacity of the enabled tables only.
          totalCapacity: { $sum: { $cond: ['$isActive', '$capacity', 0] } },
        },
      },
    ]) as Promise<OverviewRow[]>,
    // At most one ACTIVE session per table (unique partial index).
    TableSessionModel.distinct('tableId', {
      establishmentId: auth.establishmentId,
      status: 'ACTIVE',
    }),
    // An admission linked to a session is a join PIN for an already occupied table, not a pending
    // arrival. Expired admissions are ignored even if the TTL cleanup has not removed them yet.
    TableAdmissionModel.distinct('tableId', {
      establishmentId: auth.establishmentId,
      state: 'ACTIVE',
      tableSessionId: null,
      expiresAt: { $gt: now },
    }),
  ]);

  const row = rows[0];
  const totalTables = row?.totalTables ?? 0;
  const enabledTables = row?.enabledTables ?? 0;

  const operationalTable = { establishmentId: auth.establishmentId, archivedAt: null, isActive: true };
  const [occupiedTables, pendingAdmissions] = await Promise.all([
    activeTableIds.length === 0
      ? 0
      : TableModel.countDocuments({ ...operationalTable, _id: { $in: activeTableIds } }),
    pendingAdmissionTableIds.length === 0
      ? 0
      : TableModel.countDocuments({ ...operationalTable, _id: { $in: pendingAdmissionTableIds } }),
  ]);
  const availableTables = Math.max(0, enabledTables - occupiedTables);

  return {
    totalTables,
    enabledTables,
    availableTables,
    occupiedTables,
    inactiveTables: row?.inactiveTables ?? 0,
    totalCapacity: row?.totalCapacity ?? 0,
    occupancyPercent: enabledTables === 0 ? 0 : Math.round((occupiedTables / enabledTables) * 100),
    activeSessions: activeTableIds.length,
    pendingAdmissions,
  };
}

// Recent operational activity of the establishment, newest first, paginated.
export async function getDashboardActivity(auth: Auth, page: number, limit: number) {
  const filter = { establishmentId: auth.establishmentId, action: { $in: ACTIVITY_ACTIONS } };

  const [events, total] = await Promise.all([
    AuditEventModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<ActivityDoc[]>(),
    AuditEventModel.countDocuments(filter),
  ]);

  return {
    items: events.map((event) => {
      const meta = activityMeta(event.metadata);
      return {
        id: event._id.toString(),
        action: event.action as ActivityAction,
        actorType: event.actorType,
        tableNumber: meta.tableNumber,
        requestType: meta.requestType,
        createdAt: event.createdAt?.toISOString() ?? null,
      };
    }),
    total,
    page,
    limit,
  };
}
