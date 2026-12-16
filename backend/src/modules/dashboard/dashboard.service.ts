import { TableAdmissionModel } from '../table-sessions/table-admission.model.js';
import { TableSessionModel } from '../table-sessions/table-session.model.js';
import { TableModel } from '../tables/table.model.js';

type Auth = Express.Request['auth'];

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
