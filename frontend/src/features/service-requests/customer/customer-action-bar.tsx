'use client';

import { Bell, CheckCircle2, Loader2, Receipt, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useRequireCustomerSession } from '@/features/table-sessions/use-require-customer-session';
import { useNow } from '@/hooks/use-now';
import { ApiError } from '@/lib/api-client';

import { useCreateCustomerRequest, useCustomerRequests } from './use-customer-requests';

// How long «Solicitud atendida» stays visible after the waiter attended the table.
const RESOLVED_VISIBLE_SECONDS = 60;

type Props = {
    qrToken: string;
    // The bill buttons are connected by whoever builds the bill (VALEN-13 and VALEN-14).
    // If a handler is not given, its button is not shown: no button that does nothing.
    onRequestBill?: () => void;
    onSplitBill?: () => void;
};

// Fixed bar at the bottom of the table page. The private buttons ask for the PIN if this phone has
// not entered yet, and continue with the action once it is accepted.
export function CustomerActionBar({ qrToken, onRequestBill, onSplitBill }: Props) {
    const { authorized, requireSession, pinSheet } = useRequireCustomerSession(qrToken);
    const requests = useCustomerRequests(qrToken, authorized);
    const create = useCreateCustomerRequest(qrToken);
    const now = useNow();

    const call = authorized ? (requests.data?.requests.CALL_WAITER ?? null) : null;
    const callOpen = call?.status === 'PENDING' || call?.status === 'IN_PROGRESS';

    // The message always comes from the state the server confirmed.
    let message: string | null = null;
    if (call?.status === 'PENDING') message = 'Solicitud enviada';
    else if (call?.status === 'IN_PROGRESS') message = 'El mozo fue avisado';
    else if (call?.status === 'RESOLVED' && call.resolvedAt) {
        const seconds = (now - new Date(call.resolvedAt).getTime()) / 1000;
        if (seconds < RESOLVED_VISIBLE_SECONDS) message = 'Solicitud atendida';
    } else if (call?.status === 'CANCELLED') message = 'La solicitud fue cancelada. Podés volver a llamar.';

    const errorMessage = create.isError
        ? create.error instanceof ApiError
            ? create.error.message
            : 'No pudimos enviar la solicitud. Revisá tu conexión y probá de nuevo.'
        : null;

    return (
        <>
            <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white pb-[env(safe-area-inset-bottom)]">
                <div className="mx-auto max-w-md space-y-2 p-3">
                    <div aria-live="polite" className="min-h-5 text-center text-sm font-medium">
                        {errorMessage ? (
                            <span role="alert" className="text-status-call">
                                {errorMessage}
                            </span>
                        ) : message ? (
                            <span className="inline-flex items-center gap-1 text-status-progress">
                                <CheckCircle2 className="size-4" aria-hidden="true" />
                                {message}
                            </span>
                        ) : null}
                    </div>

                    <div className="flex gap-2">
                        <Button
                            className="h-12 flex-1 flex-col gap-0.5 text-xs"
                            disabled={create.isPending || callOpen}
                            onClick={() => requireSession(() => create.mutate('CALL_WAITER'))}>
                            {create.isPending ? (
                                <Loader2 className="animate-spin" aria-hidden="true" />
                            ) : (
                                <Bell aria-hidden="true" />
                            )}
                            Llamar al mozo
                        </Button>
                        {onRequestBill ? (
                            <Button
                                variant="outline"
                                className="h-12 flex-1 flex-col gap-0.5 text-xs"
                                onClick={() => requireSession(onRequestBill)}>
                                <Receipt aria-hidden="true" />
                                Pedir la cuenta
                            </Button>
                        ) : null}
                        {onSplitBill ? (
                            <Button
                                variant="outline"
                                className="h-12 flex-1 flex-col gap-0.5 text-xs"
                                onClick={() => requireSession(onSplitBill)}>
                                <Users aria-hidden="true" />
                                Dividir cuenta
                            </Button>
                        ) : null}
                    </div>
                </div>
            </div>
            {pinSheet}
        </>
    );
}
