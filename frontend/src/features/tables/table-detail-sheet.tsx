'use client';

import {
    Archive,
    Check,
    Clock,
    Copy,
    KeyRound,
    Loader2,
    Pencil,
    QrCode,
    UserPlus,
    Users,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useSession } from '@/features/auth/use-session';
import { TableConsumptions } from '@/features/bills/table-consumptions';
import { STATUS_META, TYPE_META } from '@/features/service-requests/request-meta';
import { useOpenRequestsByTable } from '@/features/service-requests/use-requests-by-table';
import { useNow } from '@/hooks/use-now';
import { ApiError } from '@/lib/api-client';
import { copyText } from '@/lib/clipboard';
import { cn } from '@/lib/utils';
import type { TableAdmissionDto, TableDto } from '@/types/api';

import { formatDateTime, formatElapsed, formatTime, openingSourceLabel } from './table-meta';
import { TableStatusBadge } from './table-status-badge';
import {
    SESSIONS_PAGE_SIZE,
    useCloseSession,
    useIssueAdmission,
    useOpenSession,
    useTableSessions,
} from './use-table-sessions';
import { useArchiveTable, useTable } from './use-tables';

type Props = {
    open: boolean;
    tableId: string | null;
    onOpenChange: (open: boolean) => void;
    onEdit: (table: TableDto) => void;
    onQr: (table: TableDto) => void;
    onArchived: () => void;
};

function errorText(error: unknown, fallback: string): string {
    return error instanceof ApiError ? error.message : fallback;
}

export function TableDetailSheet({ open, tableId, onOpenChange, onEdit, onQr, onArchived }: Props) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="right"
                className="w-full gap-0 overflow-y-auto p-0 data-[side=right]:w-full sm:max-w-md">
                {open && tableId ? (
                    <DetailContent
                        key={tableId}
                        tableId={tableId}
                        onEdit={onEdit}
                        onQr={onQr}
                        onArchived={onArchived}
                    />
                ) : null}
            </SheetContent>
        </Sheet>
    );
}

function DetailContent({
    tableId,
    onEdit,
    onQr,
    onArchived,
}: {
    tableId: string;
    onEdit: (table: TableDto) => void;
    onQr: (table: TableDto) => void;
    onArchived: () => void;
}) {
    const table = useTable(tableId);
    const session = useSession();
    const timeZone = session.data?.establishment.timezone;
    const now = useNow(1000);
    const { byTable } = useOpenRequestsByTable();

    const [historyPage, setHistoryPage] = useState(1);
    const history = useTableSessions(tableId, historyPage);

    const issueAdmission = useIssueAdmission(tableId);
    const openSession = useOpenSession(tableId);
    const closeSession = useCloseSession();
    const archiveTable = useArchiveTable();

    const [pin, setPin] = useState<TableAdmissionDto | null>(null);
    const [copied, setCopied] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
    const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);
    const [manualOpen, setManualOpen] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(timer);
    }, [copied]);

    if (table.isPending) {
        return (
            <div className="space-y-4 p-4">
                <SheetHeader className="p-0">
                    <SheetTitle>Detalle de la mesa</SheetTitle>
                    <SheetDescription>Cargando datos de la mesa…</SheetDescription>
                </SheetHeader>
                <LoadingSkeleton rows={4} />
            </div>
        );
    }

    if (table.isError) {
        return (
            <div className="space-y-4 p-4">
                <SheetHeader className="p-0">
                    <SheetTitle>Detalle de la mesa</SheetTitle>
                    <SheetDescription>No pudimos cargar la mesa.</SheetDescription>
                </SheetHeader>
                <ErrorMessage onRetry={() => void table.refetch()} />
            </div>
        );
    }

    const data = table.data;
    const active = data.activeSession;
    const occupied = data.status === 'OCCUPIED' && active !== null;
    const inactive = data.status === 'INACTIVE';
    const openRequests = byTable.get(data.id) ?? {};
    const requests = [openRequests.CALL_WAITER, openRequests.REQUEST_BILL].filter(
        (request) => request !== undefined,
    );
    const pinExpired = pin !== null && new Date(pin.expiresAt).getTime() <= now;

    const historyItems = history.data?.items ?? [];
    const historyTotalPages = history.data ? Math.max(1, Math.ceil(history.data.total / SESSIONS_PAGE_SIZE)) : 1;

    async function onIssueAdmission() {
        setActionError(null);
        setCopied(false);
        try {
            const admission = await issueAdmission.mutateAsync();
            setPin(admission);
        } catch (error) {
            setActionError(errorText(error, 'No pudimos habilitar la llegada. Probá de nuevo.'));
        }
    }

    async function onCopyPin() {
        if (!pin) return;
        const ok = await copyText(pin.pin);
        if (ok) setCopied(true);
        else setActionError('No pudimos copiar el PIN. Dictalo directamente.');
    }

    async function onCloseSession() {
        if (!active) return;
        setActionError(null);
        try {
            await closeSession.mutateAsync(active.id);
            setConfirmCloseOpen(false);
            setPin(null);
        } catch (error) {
            setConfirmCloseOpen(false);
            setActionError(errorText(error, 'No pudimos liberar la mesa. Probá de nuevo.'));
        }
    }

    async function onArchive() {
        setActionError(null);
        try {
            await archiveTable.mutateAsync(data.id);
            setConfirmArchiveOpen(false);
            onArchived();
        } catch (error) {
            setConfirmArchiveOpen(false);
            setActionError(errorText(error, 'No pudimos archivar la mesa. Probá de nuevo.'));
        }
    }

    return (
        <>
            <div className="border-b p-4">
                <SheetHeader className="p-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <SheetTitle className="text-xl">
                            Mesa {data.number}
                            {data.name ? ` · ${data.name}` : ''}
                        </SheetTitle>
                        <TableStatusBadge status={data.status} />
                    </div>
                    <SheetDescription>
                        {data.capacity} {data.capacity === 1 ? 'persona' : 'personas'}
                        {data.sector ? ` · ${data.sector}` : ''}
                    </SheetDescription>
                </SheetHeader>
            </div>

            <div className="space-y-5 p-4">
                {inactive ? (
                    <p className="rounded-lg border border-status-inactive/30 bg-status-inactive/5 p-3 text-sm">
                        La mesa está desactivada. Para ocuparla o habilitar llegadas, primero reactivala desde
                        «Editar».
                    </p>
                ) : null}

                {active ? (
                    <section
                        aria-label="Sesión activa"
                        className="space-y-3 rounded-xl border border-status-occupied/30 bg-status-occupied/10 p-3">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-status-occupied">
                            <span className="inline-flex items-center gap-1.5">
                                <Clock className="size-4" aria-hidden="true" />
                                Ocupada hace {formatElapsed(active.openedAt, now)}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <Users className="size-4" aria-hidden="true" />
                                {active.guestCount !== null
                                    ? `${active.guestCount} ${active.guestCount === 1 ? 'comensal' : 'comensales'}`
                                    : 'Comensales sin informar'}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {openingSourceLabel(active.openingSource)} · desde las{' '}
                            {formatTime(active.openedAt, timeZone)}
                        </p>
                        <TableConsumptions sessionId={active.id} />
                    </section>
                ) : null}

                {!inactive ? (
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant={occupied ? 'outline' : 'default'}
                            onClick={() => void onIssueAdmission()}
                            disabled={issueAdmission.isPending}>
                            {issueAdmission.isPending ? (
                                <Loader2 className="animate-spin" aria-hidden="true" />
                            ) : (
                                <KeyRound aria-hidden="true" />
                            )}
                            Habilitar llegada
                        </Button>
                        {!occupied ? (
                            <Button variant="outline" onClick={() => setManualOpen(true)}>
                                <UserPlus aria-hidden="true" />
                                Ocupar manualmente
                            </Button>
                        ) : (
                            <Button
                                variant="destructive"
                                onClick={() => setConfirmCloseOpen(true)}
                                disabled={closeSession.isPending}>
                                Liberar mesa
                            </Button>
                        )}
                    </div>
                ) : null}

                {!inactive && !occupied ? (
                    <p className="text-xs text-muted-foreground">
                        «Habilitar llegada» genera un PIN para que el grupo active la mesa desde el QR. «Ocupar
                        manualmente» la ocupa sin usar el QR.
                    </p>
                ) : null}
                {occupied ? (
                    <p className="text-xs text-muted-foreground">
                        «Habilitar llegada» genera un PIN para que más comensales se sumen a esta misma sesión.
                    </p>
                ) : null}

                {pin ? (
                    <section
                        aria-label="PIN de llegada"
                        className={cn(
                            'space-y-2 rounded-xl border-2 border-dashed p-4 text-center',
                            pinExpired ? 'border-status-inactive/40 bg-muted/30' : 'border-brand-500/40 bg-brand-50',
                        )}>
                        <p className="text-sm font-medium">
                            {occupied ? 'PIN de incorporación' : 'PIN de llegada'}
                        </p>
                        <p
                            className={cn(
                                'font-mono text-4xl font-bold tracking-[0.35em] sm:text-5xl',
                                pinExpired && 'text-muted-foreground line-through',
                            )}
                            aria-label={`PIN: ${pin.pin.split('').join(' ')}`}>
                            {pin.pin}
                        </p>
                        {pinExpired ? (
                            <p className="text-sm font-medium text-status-call">
                                El PIN venció. Generá uno nuevo.
                            </p>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                Vence a las {formatTime(pin.expiresAt, timeZone)} · se muestra una sola vez.
                            </p>
                        )}
                        <div className="flex flex-wrap justify-center gap-2">
                            <Button variant="outline" size="sm" onClick={() => void onCopyPin()} disabled={pinExpired}>
                                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                                {copied ? 'PIN copiado' : 'Copiar PIN'}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void onIssueAdmission()}
                                disabled={issueAdmission.isPending}>
                                Nuevo PIN
                            </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            El cliente escanea el QR de la mesa, abre el enlace e ingresa este PIN una sola vez en su
                            celular.
                        </p>
                    </section>
                ) : null}

                {actionError ? (
                    <p role="alert" className="rounded-md bg-status-call/10 p-3 text-sm text-status-call">
                        {actionError}
                    </p>
                ) : null}

                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => onEdit(data)}>
                        <Pencil aria-hidden="true" />
                        Editar
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onQr(data)}>
                        <QrCode aria-hidden="true" />
                        Ver QR
                    </Button>
                </div>

                <section aria-label="Solicitudes de la mesa" className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold">Solicitudes</h3>
                        <Link href="/dashboard/requests" className="text-xs text-brand-600 hover:underline">
                            Ir a solicitudes
                        </Link>
                    </div>
                    {requests.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No hay solicitudes abiertas para esta mesa.</p>
                    ) : (
                        <ul className="space-y-2">
                            {requests.map((request) => {
                                const type = TYPE_META[request.type];
                                return (
                                    <li
                                        key={request.id}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-sm">
                                        <span className="inline-flex items-center gap-2 font-medium">
                                            <type.icon className="size-4" aria-hidden="true" />
                                            {type.label}
                                        </span>
                                        <Badge className={cn('h-auto py-0.5', STATUS_META[request.status].badge)}>
                                            {STATUS_META[request.status].label}
                                        </Badge>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                {/* Espacio reservado para los consumos de la sesión (cuenta digital). */}
                <section aria-label="Consumos de la mesa" className="space-y-2">
                    <h3 className="text-sm font-semibold">Consumos</h3>
                    <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                        {occupied
                            ? 'Acá se van a listar los consumos registrados por caja y el total de la mesa.'
                            : 'Sin sesión activa. Los consumos se registran cuando la mesa está ocupada.'}
                    </div>
                </section>

                <section aria-label="Historial de sesiones" className="space-y-2">
                    <h3 className="text-sm font-semibold">Historial de sesiones</h3>

                    {history.isPending ? <LoadingSkeleton rows={2} /> : null}
                    {history.isError ? (
                        <ErrorMessage message="No pudimos cargar el historial." onRetry={() => void history.refetch()} />
                    ) : null}
                    {history.data && historyItems.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Esta mesa todavía no tuvo sesiones.</p>
                    ) : null}

                    {historyItems.length > 0 ? (
                        <ul className="divide-y rounded-lg border">
                            {historyItems.map((item) => (
                                <li key={item.id} className="space-y-1 p-3 text-sm">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-medium">
                                            {formatDateTime(item.openedAt, timeZone)}
                                        </span>
                                        <Badge
                                            className={cn(
                                                'h-auto py-0.5',
                                                item.status === 'ACTIVE'
                                                    ? 'bg-status-occupied/15 text-status-occupied'
                                                    : 'bg-status-inactive/10 text-status-inactive',
                                            )}>
                                            {item.status === 'ACTIVE' ? 'En curso' : 'Cerrada'}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {openingSourceLabel(item.openingSource)}
                                        {item.guestCount !== null ? ` · ${item.guestCount} comensales` : ''}
                                        {item.closedAt
                                            ? ` · Duración: ${formatElapsed(item.openedAt, new Date(item.closedAt).getTime())}`
                                            : ` · Hace ${formatElapsed(item.openedAt, now)}`}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    ) : null}

                    {history.data && history.data.total > SESSIONS_PAGE_SIZE ? (
                        <div className="flex items-center justify-between gap-2 text-sm">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={historyPage <= 1}
                                onClick={() => setHistoryPage((value) => Math.max(1, value - 1))}>
                                Anterior
                            </Button>
                            <span className="text-xs text-muted-foreground">
                                Página {historyPage} de {historyTotalPages}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={historyPage >= historyTotalPages}
                                onClick={() => setHistoryPage((value) => value + 1)}>
                                Siguiente
                            </Button>
                        </div>
                    ) : null}
                </section>

                <section aria-label="Archivar mesa" className="border-t pt-4">
                    <Button
                        variant="outline"
                        size="sm"
                        className="text-status-call hover:text-status-call"
                        disabled={occupied || archiveTable.isPending}
                        onClick={() => setConfirmArchiveOpen(true)}>
                        <Archive aria-hidden="true" />
                        Archivar mesa
                    </Button>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {occupied
                            ? 'Primero liberá la mesa para poder archivarla.'
                            : 'La mesa sale de la operación y no se puede volver a usar. Su historial se conserva.'}
                    </p>
                </section>
            </div>

            <ConfirmDialog
                open={confirmCloseOpen}
                onOpenChange={setConfirmCloseOpen}
                title={`Liberar mesa ${data.number}`}
                description="Se cierra la sesión activa, se revocan los accesos de los clientes y se cancelan las solicitudes abiertas. La mesa queda disponible para el próximo grupo."
                confirmLabel="Liberar mesa"
                destructive
                loading={closeSession.isPending}
                onConfirm={() => void onCloseSession()}
            />

            <ConfirmDialog
                open={confirmArchiveOpen}
                onOpenChange={setConfirmArchiveOpen}
                title={`Archivar mesa ${data.number}`}
                description="La mesa deja de aparecer en la operación y no se puede volver a usar. Su historial se conserva."
                confirmLabel="Archivar"
                destructive
                loading={archiveTable.isPending}
                onConfirm={() => void onArchive()}
            />

            <ManualOpenDialog
                open={manualOpen}
                onOpenChange={setManualOpen}
                tableNumber={data.number}
                loading={openSession.isPending}
                onSubmit={async (guestCount) => {
                    await openSession.mutateAsync(guestCount);
                    setPin(null);
                    setManualOpen(false);
                }}
            />
        </>
    );
}

function ManualOpenDialog({
    open,
    onOpenChange,
    tableNumber,
    loading,
    onSubmit,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tableNumber: number;
    loading: boolean;
    onSubmit: (guestCount: number | undefined) => Promise<void>;
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                {open ? (
                    <ManualOpenForm
                        tableNumber={tableNumber}
                        loading={loading}
                        onCancel={() => onOpenChange(false)}
                        onSubmit={onSubmit}
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    );
}

function ManualOpenForm({
    tableNumber,
    loading,
    onCancel,
    onSubmit,
}: {
    tableNumber: number;
    loading: boolean;
    onCancel: () => void;
    onSubmit: (guestCount: number | undefined) => Promise<void>;
}) {
    const [guestCount, setGuestCount] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit() {
        setError(null);
        let parsed: number | undefined;
        if (guestCount.trim() !== '') {
            const value = Number(guestCount);
            if (!Number.isInteger(value) || value < 1 || value > 100) {
                setError('Ingresá un número entero entre 1 y 100, o dejalo vacío.');
                return;
            }
            parsed = value;
        }
        setSubmitting(true);
        try {
            await onSubmit(parsed);
        } catch (err) {
            setError(errorText(err, 'No pudimos ocupar la mesa. Probá de nuevo.'));
        } finally {
            setSubmitting(false);
        }
    }

    const busy = submitting || loading;

    return (
        <>
            <DialogHeader>
                <DialogTitle>Ocupar mesa {tableNumber} manualmente</DialogTitle>
                <DialogDescription>
                    La mesa pasa a ocupada con una sesión abierta por caja. Podés cargar la cantidad de
                    comensales o dejarla sin informar.
                </DialogDescription>
            </DialogHeader>
            <form
                noValidate
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    void handleSubmit();
                }}>
                <div className="space-y-2">
                    <Label htmlFor="manual-guest-count">Comensales (opcional)</Label>
                    <Input
                        id="manual-guest-count"
                        type="number"
                        min={1}
                        max={100}
                        inputMode="numeric"
                        value={guestCount}
                        onChange={(event) => setGuestCount(event.target.value)}
                        placeholder="Por ejemplo: 4"
                        aria-invalid={error ? true : undefined}
                    />
                </div>
                {error ? (
                    <p role="alert" className="rounded-md bg-status-call/10 p-3 text-sm text-status-call">
                        {error}
                    </p>
                ) : null}
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={busy}>
                        {busy ? (
                            <>
                                <Loader2 className="animate-spin" aria-hidden="true" />
                                Ocupando…
                            </>
                        ) : (
                            'Ocupar mesa'
                        )}
                    </Button>
                </div>
            </form>
        </>
    );
}
