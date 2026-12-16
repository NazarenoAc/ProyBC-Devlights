'use client';

import { BellOff, BellRing, CheckCircle2, Monitor, Send, XCircle } from 'lucide-react';
import { useState } from 'react';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAlerts } from '@/features/service-requests/alerts-provider';
import { CancelRequestDialog } from '@/features/service-requests/cancel-request-dialog';
import { DELAY_THRESHOLD_SECONDS, STATUS_META, TYPE_META, formatWait } from '@/features/service-requests/request-meta';
import type { StaffServiceRequest } from '@/features/service-requests/types';
import {
    useAcceptRequest,
    useCancelRequest,
    useOpenRequests,
    useResolveRequest,
} from '@/features/service-requests/use-service-requests';
import { useNow } from '@/hooks/use-now';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

function errorText(error: unknown): string {
    return error instanceof ApiError ? error.message : 'No pudimos completar la acción. Probá de nuevo.';
}

export default function RequestsPage() {
    const requests = useOpenRequests();
    const { soundEnabled, toggleSound } = useAlerts();
    const now = useNow();

    const accept = useAcceptRequest();
    const resolve = useResolveRequest();
    const cancel = useCancelRequest();
    const [actionError, setActionError] = useState<string | null>(null);
    const [cancelling, setCancelling] = useState<StaffServiceRequest | null>(null);
    const [cancelError, setCancelError] = useState<string | null>(null);

    const busy = accept.isPending || resolve.isPending;

    async function run(action: () => Promise<unknown>) {
        setActionError(null);
        try {
            await action();
        } catch (error) {
            // For example 409: another cashier already changed it. The list was refreshed.
            setActionError(errorText(error));
        }
    }

    async function confirmCancel(reason: string) {
        if (!cancelling) return;
        setCancelError(null);
        try {
            await cancel.mutateAsync({ id: cancelling.id, reason });
            setCancelling(null);
        } catch (error) {
            setCancelError(errorText(error));
        }
    }

    const items = requests.data?.items ?? [];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold">Solicitudes</h2>
                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" asChild>
                        <a href="/monitor" target="_blank" rel="noopener noreferrer">
                            <Monitor aria-hidden="true" />
                            Abrir monitor de mozos
                        </a>
                    </Button>
                    <Button variant={soundEnabled ? 'secondary' : 'default'} onClick={toggleSound}>
                        {soundEnabled ? <BellRing aria-hidden="true" /> : <BellOff aria-hidden="true" />}
                        {soundEnabled ? 'Sonido activado' : 'Activar sonido'}
                    </Button>
                </div>
            </div>

            {!soundEnabled ? (
                <p className="rounded-lg border border-status-occupied/40 bg-status-occupied/10 p-3 text-sm">
                    El sonido está desactivado. Los avisos se ven igual en pantalla, pero no suenan hasta que lo actives.
                </p>
            ) : null}

            {actionError ? (
                <p role="alert" className="rounded-lg bg-status-call/10 p-3 text-sm text-status-call">
                    {actionError}
                </p>
            ) : null}

            {requests.isPending ? <LoadingSkeleton /> : null}
            {requests.isError ? <ErrorMessage onRetry={() => void requests.refetch()} /> : null}

            {requests.data && items.length === 0 ? (
                <EmptyState title="No hay solicitudes abiertas" description="Cuando una mesa llame, la ves acá al instante." />
            ) : null}

            {items.length > 0 ? (
                <ul className="space-y-3" aria-label="Solicitudes abiertas, de la más antigua a la más nueva">
                    {items.map((request) => {
                        const type = TYPE_META[request.type];
                        const waited = (now - new Date(request.requestedAt).getTime()) / 1000;
                        const late = request.status === 'PENDING' && waited > DELAY_THRESHOLD_SECONDS;
                        return (
                            <li
                                key={request.id}
                                className={cn(
                                    'rounded-xl border bg-white p-4 shadow-sm',
                                    late && 'border-status-call ring-2 ring-status-call/30',
                                )}>
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <span className={cn('flex size-11 items-center justify-center rounded-lg', type.iconBox)}>
                                            <type.icon className="size-6" aria-hidden="true" />
                                        </span>
                                        <div>
                                            <p className="text-lg font-bold">
                                                Mesa {request.tableNumber}
                                                {request.tableName ? ` · ${request.tableName}` : ''}
                                            </p>
                                            <p className="text-sm">{type.label}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-1 text-right">
                                        <Badge className={STATUS_META[request.status].badge}>
                                            {STATUS_META[request.status].label}
                                        </Badge>
                                        <p className={cn('text-sm tabular-nums', late && 'font-semibold text-status-call')}>
                                            Esperando {formatWait(waited)}
                                            {late ? ' · Demora' : ''}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 flex flex-wrap gap-2">
                                    {request.status === 'PENDING' ? (
                                        <Button disabled={busy} onClick={() => void run(() => accept.mutateAsync(request.id))}>
                                            <Send aria-hidden="true" />
                                            Enviar mozo
                                        </Button>
                                    ) : null}
                                    {request.status === 'IN_PROGRESS' ? (
                                        <Button disabled={busy} onClick={() => void run(() => resolve.mutateAsync(request.id))}>
                                            <CheckCircle2 aria-hidden="true" />
                                            Marcar atendida
                                        </Button>
                                    ) : null}
                                    <Button
                                        variant="outline"
                                        disabled={busy}
                                        onClick={() => {
                                            setCancelError(null);
                                            setCancelling(request);
                                        }}>
                                        <XCircle aria-hidden="true" />
                                        Cancelar
                                    </Button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            ) : null}

            <CancelRequestDialog
                open={cancelling !== null}
                onOpenChange={(open) => {
                    if (!open) setCancelling(null);
                }}
                tableNumber={cancelling?.tableNumber ?? null}
                loading={cancel.isPending}
                error={cancelError}
                onConfirm={(reason) => void confirmCancel(reason)}
            />
        </div>
    );
}
