'use client';

import { KeyRound, Loader2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ApiError } from '@/lib/api-client';

import { useJoinTable } from './use-customer-session';

type PinSheetProps = {
    qrToken: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    // Runs once the PIN was accepted, for example to continue with the action the customer tapped.
    onAuthorized: () => void;
};

// The server already answers clear messages: wrong PIN, expired, locked or too many attempts.
function errorText(error: unknown): string {
    if (error instanceof ApiError) return error.fields?.pin ?? error.message;
    return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
}

// Bottom panel where the customer types the PIN the staff gave them. It is needed once per phone.
export function PinSheet({ qrToken, open, onOpenChange, onAuthorized }: PinSheetProps) {
    const [pin, setPin] = useState('');
    const join = useJoinTable(qrToken);
    const { reset } = join;

    // Every time it opens it starts empty, without the previous error.
    useEffect(() => {
        if (open) {
            setPin('');
            reset();
        }
    }, [open, reset]);

    function onSubmit(event: FormEvent) {
        event.preventDefault();
        if (pin.length !== 6 || join.isPending) return;
        join.mutate(pin, {
            onSuccess: () => {
                onOpenChange(false);
                onAuthorized();
            },
            onError: () => setPin(''),
        });
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="bottom"
                className="mx-auto max-w-md rounded-t-2xl pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <SheetHeader>
                    <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                        <KeyRound className="size-5" aria-hidden="true" />
                    </div>
                    <SheetTitle>Ingresá el PIN de la mesa</SheetTitle>
                    <SheetDescription>
                        Pedíselo al personal del local. Lo ponés una sola vez en este celular.
                    </SheetDescription>
                </SheetHeader>

                <form onSubmit={onSubmit} noValidate className="space-y-4 px-4">
                    <div className="space-y-2">
                        <Label htmlFor="table-pin" className="sr-only">
                            PIN de 6 números
                        </Label>
                        <Input
                            id="table-pin"
                            value={pin}
                            // A typed letter never gets in, so the field never has to undo a keystroke.
                            // Pasted text goes through and onChange keeps only its digits.
                            onBeforeInput={(event) => {
                                if (event.data?.length === 1 && /\D/.test(event.data)) event.preventDefault();
                            }}
                            onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            placeholder="••••••"
                            aria-invalid={join.isError ? true : undefined}
                            aria-describedby={join.isError ? 'table-pin-error' : undefined}
                            className="h-14 text-center font-mono text-3xl tracking-[0.5em] md:text-3xl"
                            autoFocus
                        />
                    </div>

                    {join.isError ? (
                        <p
                            id="table-pin-error"
                            role="alert"
                            className="rounded-md bg-status-call/10 p-3 text-sm text-status-call">
                            {errorText(join.error)}
                        </p>
                    ) : null}

                    <Button
                        type="submit"
                        size="lg"
                        className="h-11 w-full"
                        disabled={pin.length !== 6 || join.isPending}>
                        {join.isPending ? (
                            <>
                                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                                Verificando…
                            </>
                        ) : (
                            'Ingresar'
                        )}
                    </Button>
                </form>
            </SheetContent>
        </Sheet>
    );
}
