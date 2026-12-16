'use client';

import { LayoutGrid, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Button } from '@/components/ui/button';
import { useSession } from '@/features/auth/use-session';
import { activityMeta, formatActivityDate } from '@/features/dashboard/activity-meta';
import { useDashboardActivity } from '@/features/dashboard/use-dashboard-activity';
import { useDashboardOverview } from '@/features/dashboard/use-dashboard-overview';
import { useOpenRequests } from '@/features/service-requests/use-service-requests';
import { cn } from '@/lib/utils';

function Kpi({ label, value, icon: Icon }: { label: string; value: string | number; icon?: LucideIcon }) {
    return (
        <div className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">{label}</p>
                {Icon ? <Icon className="size-4 text-muted-foreground" aria-hidden="true" /> : null}
            </div>
            <p className="mt-1 text-3xl font-bold">{value}</p>
        </div>
    );
}

export default function DashboardPage() {
    const overview = useDashboardOverview();
    const requests = useOpenRequests();
    const activity = useDashboardActivity();
    const session = useSession();
    const timeZone = session.data?.establishment.timezone;

    const openRequests = requests.data?.items ?? [];
    const activityItems = activity.data?.items ?? [];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold">Inicio</h2>
                <Button variant="outline" asChild>
                    <Link href="/dashboard/tables">
                        <LayoutGrid aria-hidden="true" />
                        Ir a mesas
                    </Link>
                </Button>
            </div>

            {overview.isPending ? <LoadingSkeleton rows={2} /> : null}
            {overview.isError ? <ErrorMessage onRetry={() => void overview.refetch()} /> : null}

            {overview.data && overview.data.totalTables === 0 ? (
                <EmptyState
                    icon={LayoutGrid}
                    title="Todavía no hay mesas"
                    description="Cuando se carguen, vas a ver acá el estado del salón."
                    action={
                        <Button asChild>
                            <Link href="/dashboard/tables">Cargar mesas</Link>
                        </Button>
                    }
                />
            ) : null}

            {overview.data && overview.data.totalTables > 0 ? (
                <section
                    aria-label="Indicadores del salón"
                    className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <Kpi label="Mesas" value={overview.data.totalTables} />
                    <Kpi label="Habilitadas" value={overview.data.enabledTables} />
                    <Kpi label="Disponibles" value={overview.data.availableTables} />
                    <Kpi label="Ocupadas" value={overview.data.occupiedTables} />
                    <Kpi label="Inactivas" value={overview.data.inactiveTables} />
                    <Kpi label="Capacidad habilitada" value={overview.data.totalCapacity} />
                    <Kpi label="Ocupación" value={`${overview.data.occupancyPercent}%`} />
                    <Kpi label="Sesiones activas" value={overview.data.activeSessions} />
                    <Kpi label="Llegadas pendientes" value={overview.data.pendingAdmissions} />
                </section>
            ) : null}

            {requests.data ? (
                <section aria-label="Solicitudes de atención" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Kpi
                        label="Solicitudes pendientes"
                        value={openRequests.filter((r) => r.status === 'PENDING').length}
                    />
                    <Kpi
                        label="Solicitudes en curso"
                        value={openRequests.filter((r) => r.status === 'IN_PROGRESS').length}
                    />
                </section>
            ) : null}

            <section aria-label="Actividad reciente" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold">Actividad reciente</h3>
                    <Link href="/dashboard/requests" className="text-sm text-brand-600 hover:underline">
                        Ver solicitudes
                    </Link>
                </div>

                {activity.isPending ? <LoadingSkeleton rows={3} /> : null}
                {activity.isError ? (
                    <ErrorMessage
                        message="No pudimos cargar la actividad reciente."
                        onRetry={() => void activity.refetch()}
                    />
                ) : null}

                {activity.data && activityItems.length === 0 ? (
                    <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                        Todavía no hay movimientos para mostrar. Acá vas a ver aperturas, cierres y solicitudes.
                    </p>
                ) : null}

                {activityItems.length > 0 ? (
                    <ul className="divide-y rounded-xl border bg-white shadow-sm">
                        {activityItems.map((item) => {
                            const meta = activityMeta(item);
                            return (
                                <li key={item.id} className="flex items-center gap-3 p-3">
                                    <span
                                        className={cn(
                                            'flex size-9 shrink-0 items-center justify-center rounded-lg',
                                            meta.iconBox,
                                        )}>
                                        <meta.icon className="size-4" aria-hidden="true" />
                                    </span>
                                    <span className="min-w-0 flex-1 text-sm font-medium">{meta.label}</span>
                                    <time
                                        dateTime={item.createdAt ?? undefined}
                                        className="shrink-0 text-right text-xs text-muted-foreground">
                                        {formatActivityDate(item.createdAt, timeZone)}
                                    </time>
                                </li>
                            );
                        })}
                    </ul>
                ) : null}
            </section>
        </div>
    );
}
