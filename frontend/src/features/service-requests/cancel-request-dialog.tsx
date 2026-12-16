'use client';

import { useEffect, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tableNumber: number | null;
    loading: boolean;
    error: string | null;
    onConfirm: (reason: string) => void;
};

// Cancelling always asks for the reason: it stays in the history of the request.
export function CancelRequestDialog({ open, onOpenChange, tableNumber, loading, error, onConfirm }: Props) {
    const [reason, setReason] = useState('');
    const [touched, setTouched] = useState(false);

    useEffect(() => {
        if (open) {
            setReason('');
            setTouched(false);
        }
    }, [open]);

    const empty = reason.trim().length === 0;

    function submit(event: FormEvent) {
        event.preventDefault();
        setTouched(true);
        if (!empty) onConfirm(reason.trim());
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Cancelar solicitud{tableNumber ? ` de la mesa ${tableNumber}` : ''}</DialogTitle>
                    <DialogDescription>Escribí el motivo. Queda registrado en el historial.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} noValidate className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="cancel-reason">Motivo</Label>
                        <Input
                            id="cancel-reason"
                            maxLength={200}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            aria-invalid={touched && empty ? true : undefined}
                        />
                        {touched && empty ? <p className="text-sm text-status-call">Indicá el motivo</p> : null}
                    </div>
                    {error ? (
                        <p role="alert" className="rounded-md bg-status-call/10 p-3 text-sm text-status-call">
                            {error}
                        </p>
                    ) : null}
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            Volver
                        </Button>
                        <Button type="submit" variant="destructive" disabled={loading}>
                            {loading ? 'Cancelando…' : 'Cancelar solicitud'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
