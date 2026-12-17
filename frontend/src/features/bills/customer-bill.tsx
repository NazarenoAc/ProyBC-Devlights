'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CustomerActionBar } from '@/features/service-requests/customer/customer-action-bar';
import {
    customerRequestsKey,
    useCreateCustomerRequest,
} from '@/features/service-requests/customer/use-customer-requests';
import type { CustomerServiceRequest, ServiceRequestType } from '@/features/service-requests/types';
import { useCustomerSession } from '@/features/table-sessions/use-customer-session';
import { useRequireCustomerSession } from '@/features/table-sessions/use-require-customer-session';
import { ApiError, api } from '@/lib/api-client';
import { formatARS } from '@/lib/format';
import { splitBill } from '@/lib/split-bill';

type Bill = {
    items: { id: string; name: string; quantity: number; unitPriceMinor: number; subtotalMinor: number }[];
    totalMinor: number;
    guestCount: number | null;
};

type CurrentRequests = { requests: Record<ServiceRequestType, CustomerServiceRequest | null> };

// Barra de acciones con la cuenta y la división conectadas.
export function CustomerBill({ qrToken }: { qrToken: string }) {
    const [view, setView] = useState<'bill' | 'split' | null>(null);
    const [people, setPeople] = useState<number | null>(null);
    const session = useCustomerSession(qrToken);
    const authorized = session.data?.authorized === true;
    const { requireSession, pinSheet } = useRequireCustomerSession(qrToken);
    const base = `/public/tables/${encodeURIComponent(qrToken)}`;

    const bill = useQuery({
        queryKey: ['customer-bill', qrToken],
        queryFn: () => api.get<Bill>(`${base}/bill`),
        enabled: authorized,
        refetchInterval: 15_000,
    });
    // Comparte la caché con la barra, que es la que escucha el tiempo real.
    const requests = useQuery({
        queryKey: customerRequestsKey(qrToken),
        queryFn: () => api.get<CurrentRequests>(`${base}/service-requests/current`),
        enabled: authorized,
    });
    const create = useCreateCustomerRequest(qrToken);

    const status = requests.data?.requests.REQUEST_BILL?.status;
    const open = status === 'PENDING' || status === 'IN_PROGRESS';
    const count = people ?? Math.min(100, Math.max(2, bill.data?.guestCount ?? 2));
    const total = bill.data?.totalMinor ?? 0;
    const { base: each, extra } = splitBill(total, count);

    return (
        <>
            <div className="fixed right-3 bottom-28 z-40">
                <Button variant="outline" size="sm" onClick={() => requireSession(() => setView('bill'))}>
                    Mi cuenta{authorized && bill.data ? ` · ${formatARS(total)}` : ''}
                </Button>
            </div>

            <CustomerActionBar
                qrToken={qrToken}
                onRequestBill={() => setView('bill')}
                onSplitBill={() => setView('split')}
            />
            {pinSheet}

            <Sheet open={view !== null} onOpenChange={(isOpen) => !isOpen && setView(null)}>
                <SheetContent side="bottom" className="mx-auto max-h-[85vh] max-w-md overflow-y-auto rounded-t-2xl">
                    <SheetHeader>
                        <SheetTitle>{view === 'split' ? 'Dividir la cuenta' : 'Mi cuenta'}</SheetTitle>
                        <SheetDescription>
                            {view === 'split'
                                ? 'Es solo una referencia: no avisa a la caja.'
                                : 'Pedir la cuenta no es pagarla.'}
                        </SheetDescription>
                    </SheetHeader>

                    <div className="space-y-4 px-4 pb-6">
                        {bill.isPending ? <p>Cargando…</p> : null}
                        {bill.isError ? (
                            <p role="alert" className="text-sm text-status-call">
                                {bill.error instanceof ApiError ? bill.error.message : 'Sin conexión.'}
                                {bill.data ? ' El total puede estar desactualizado.' : ''}
                            </p>
                        ) : null}

                        {bill.data && bill.data.items.length === 0 ? <p>Sin consumos registrados</p> : null}

                        {view === 'bill' && bill.data ? (
                            <ul className="divide-y text-sm">
                                {bill.data.items.map((item) => (
                                    <li key={item.id} className="flex justify-between gap-3 py-2">
                                        <span>
                                            {item.name}
                                            <span className="block text-muted-foreground">
                                                {item.quantity} × {formatARS(item.unitPriceMinor)}
                                            </span>
                                        </span>
                                        <span className="tabular-nums">{formatARS(item.subtotalMinor)}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : null}

                        {bill.data ? (
                            <p className="flex justify-between text-lg font-bold">
                                <span>Total</span>
                                <span className="tabular-nums">{formatARS(total)}</span>
                            </p>
                        ) : null}

                        {view === 'split' && bill.data ? (
                            <div className="space-y-3">
                                <div className="flex items-center justify-center gap-4">
                                    <Button
                                        variant="outline"
                                        size="icon-lg"
                                        aria-label="Una persona menos"
                                        disabled={count <= 2}
                                        onClick={() => setPeople(count - 1)}>
                                        −
                                    </Button>
                                    <span className="font-semibold">{count} personas</span>
                                    <Button
                                        variant="outline"
                                        size="icon-lg"
                                        aria-label="Una persona más"
                                        disabled={count >= 100}
                                        onClick={() => setPeople(count + 1)}>
                                        +
                                    </Button>
                                </div>
                                {extra > 0 ? (
                                    <p className="text-center">
                                        {extra} × {formatARS(each + 1)} y {count - extra} × {formatARS(each)}
                                    </p>
                                ) : (
                                    <p className="text-center">{formatARS(each)} por persona</p>
                                )}
                            </div>
                        ) : null}

                        {view === 'bill' ? (
                            <>
                                {create.isError ? (
                                    <p role="alert" className="text-sm text-status-call">
                                        {create.error instanceof ApiError
                                            ? create.error.message
                                            : 'No pudimos enviar el pedido.'}
                                    </p>
                                ) : null}
                                {open ? (
                                    <p role="status" className="text-center font-medium text-status-progress">
                                        {status === 'PENDING' ? 'Cuenta solicitada' : 'La caja recibió tu pedido'}
                                    </p>
                                ) : null}
                                <Button
                                    className="h-11 w-full"
                                    disabled={open || create.isPending}
                                    onClick={() => create.mutate('REQUEST_BILL')}>
                                    {create.isPending ? 'Enviando…' : 'Solicitar cuenta'}
                                </Button>
                            </>
                        ) : null}
                    </div>
                </SheetContent>
            </Sheet>
        </>
    );
}
