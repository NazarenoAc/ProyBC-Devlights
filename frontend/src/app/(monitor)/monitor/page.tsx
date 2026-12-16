'use client';

import { CheckCircle2 } from 'lucide-react';

import { ConnectionStatus } from '@/components/layout/connection-status';
import { Badge } from '@/components/ui/badge';
import { useSession } from '@/features/auth/use-session';
import { DELAY_THRESHOLD_SECONDS, STATUS_META, TYPE_META, formatWait } from '@/features/service-requests/request-meta';
import { useOpenRequests } from '@/features/service-requests/use-service-requests';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';

function clock(now: number, timeZone: string): string {
    return new Intl.DateTimeFormat('es-AR', { timeStyle: 'short', timeZone, hour12: false }).format(now);
}

// Read-only screen for a TV near the cashier. It shows what each table asked for and for how long,
// with large letters. No buttons, no amounts and no names of staff: the cashier keeps coordinating
// in person and marking the attention from the panel.
export default function MonitorPage() {
    const session = useSession();
    const requests = useOpenRequests();
    const now = useNow();

    // Pending first, each group from the oldest to the newest.
    const items = [...(requests.data?.items ?? [])].sort((a, b) => {
        if (a.status !== b.status) return a.status === 'PENDING' ? -1 : 1;
        return new Date(a.requestedAt).getTime() - new Date(b.requestedAt).getTime();
    });

    return (
        <main className="min-h-screen bg-brand-900 p-6 text-white">
            <header className="mb-6 flex items-center justify-between gap-4">
                <h1 className="text-3xl font-bold">{session.data?.establishment.name ?? 'Solicitudes'}</h1>
                <div className="flex items-center gap-4 text-xl">
                    <ConnectionStatus className="rounded bg-white px-2 py-1" />
                    {session.data ? (
                        <time className="font-semibold tabular-nums">
                            {clock(now, session.data.establishment.timezone)}
                        </time>
                    ) : null}
                </div>
            </header>

            {requests.isError && !requests.data ? (
                <p role="alert" className="rounded-xl bg-white p-8 text-center text-3xl font-semibold text-status-call">
                    No se pudieron cargar las solicitudes. Avisá en caja.
                </p>
            ) : null}

            {requests.data && items.length === 0 ? (
                <div className="flex flex-col items-center gap-4 rounded-xl bg-white/10 p-16 text-center">
                    <CheckCircle2 className="size-20 text-status-available" aria-hidden="true" />
                    <p className="text-4xl font-semibold">Sin solicitudes pendientes</p>
                </div>
            ) : null}

            {items.length > 0 ? (
                <ul className="space-y-4" aria-label="Solicitudes de las mesas">
                    {items.map((request) => {
                        const type = TYPE_META[request.type];
                        const waited = (now - new Date(request.requestedAt).getTime()) / 1000;
                        const late = request.status === 'PENDING' && waited > DELAY_THRESHOLD_SECONDS;
                        return (
                            <li
                                key={request.id}
                                className={cn(
                                    'grid grid-cols-[auto_1fr_auto] items-center gap-6 rounded-xl border-l-[12px] bg-white p-5 text-brand-900',
                                    late ? 'border-status-call' : 'border-status-occupied',
                                    request.status === 'IN_PROGRESS' && 'border-status-progress',
                                )}>
                                <p className="min-w-40 text-6xl font-extrabold tabular-nums">
                                    Mesa {request.tableNumber}
                                </p>
                                <div className="space-y-2">
                                    <p className="flex items-center gap-3 text-4xl font-semibold">
                                        <type.icon className="size-10" aria-hidden="true" />
                                        {type.label}
                                    </p>
                                    <Badge className={cn('h-auto px-3 py-1 text-xl', STATUS_META[request.status].badge)}>
                                        {STATUS_META[request.status].label}
                                    </Badge>
                                </div>
                                <p
                                    className={cn(
                                        'text-right text-4xl font-bold tabular-nums',
                                        late && 'text-status-call',
                                    )}>
                                    {formatWait(waited)}
                                    {late ? <span className="block text-2xl">Demora</span> : null}
                                </p>
                            </li>
                        );
                    })}
                </ul>
            ) : null}
        </main>
    );
}
