import { TableModel } from '../tables/table.model.js';

type Auth = Express.Request['auth'];

interface OverviewRow {
  totalTables: number;
  enabledTables: number;
  inactiveTables: number;
  totalCapacity: number;
}

export async function getDashboardOverview(auth: Auth) {
  // One pass over the establishment's non-archived tables.
  const rows = (await TableModel.aggregate([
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
  ])) as OverviewRow[];

  const row = rows[0];
  const totalTables = row?.totalTables ?? 0;
  const enabledTables = row?.enabledTables ?? 0;
  // Occupied tables and pending arrivals need table sessions, which arrive in a later step.
  const occupiedTables = 0;
  const availableTables = enabledTables - occupiedTables;

  return {
    totalTables,
    enabledTables,
    availableTables,
    occupiedTables,
    inactiveTables: row?.inactiveTables ?? 0,
    totalCapacity: row?.totalCapacity ?? 0,
    occupancyPercent: enabledTables === 0 ? 0 : Math.round((occupiedTables / enabledTables) * 100),
  };
}
