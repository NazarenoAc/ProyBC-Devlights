'use client';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { useDashboardOverview } from '@/features/dashboard/use-dashboard-overview';
import { useOpenRequests } from '@/features/service-requests/use-service-requests';

function Kpi({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="rounded-xl border bg-white p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-3xl font-bold">{value}</p>
        </div>
    );
}

export default function DashboardPage() {
    const overview = useDashboardOverview();
    const requests = useOpenRequests();
    const openRequests = requests.data?.items ?? [];

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">Inicio</h2>

            {overview.isPending ? <LoadingSkeleton rows={2} /> : null}
            {overview.isError ? <ErrorMessage onRetry={() => void overview.refetch()} /> : null}

            {overview.data && overview.data.totalTables === 0 ? (
                <EmptyState title="Todavía no hay mesas" description="Cuando se carguen, vas a ver acá el estado del salón." />
            ) : null}

            {overview.data && overview.data.totalTables > 0 ? (
                <section aria-label="Indicadores del salón" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Kpi label="Mesas" value={overview.data.totalTables} />
                    <Kpi label="Habilitadas" value={overview.data.enabledTables} />
                    <Kpi label="Disponibles" value={overview.data.availableTables} />
                    <Kpi label="Ocupadas" value={overview.data.occupiedTables} />
                    <Kpi label="Inactivas" value={overview.data.inactiveTables} />
                    <Kpi label="Capacidad habilitada" value={overview.data.totalCapacity} />
                    <Kpi label="Ocupación" value={`${overview.data.occupancyPercent}%`} />
                </section>
            ) : null}

            {requests.data ? (
                <section aria-label="Solicitudes de atención" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Kpi label="Solicitudes pendientes" value={openRequests.filter((r) => r.status === 'PENDING').length} />
                    <Kpi label="Solicitudes en curso" value={openRequests.filter((r) => r.status === 'IN_PROGRESS').length} />
                </section>
            ) : null}
        </div>
    );
}
