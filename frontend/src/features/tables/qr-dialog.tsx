'use client';

import { Check, Copy, Download, Loader2, Printer, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ApiError } from '@/lib/api-client';
import { copyText } from '@/lib/clipboard';
import type { TableDto } from '@/types/api';

import { useRegenerateTableQr, useTable, tableQrImageUrl } from './use-tables';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tableId: string | null;
};

function printQr(table: TableDto) {
    const win = window.open('', '_blank', 'width=640,height=760');
    if (!win) return false;
    win.document.title = `QR Mesa ${table.number}`;
    win.document.body.style.margin = '32px';
    win.document.body.style.textAlign = 'center';
    win.document.body.style.fontFamily = 'system-ui, sans-serif';
    const title = win.document.createElement('h1');
    title.textContent = `Mesa ${table.number}${table.name ? ` · ${table.name}` : ''}`;
    title.style.fontSize = '22px';
    const hint = win.document.createElement('p');
    hint.textContent = 'Escaneá este código para acceder a la mesa';
    hint.style.color = '#555';
    const img = win.document.createElement('img');
    img.alt = `QR de la mesa ${table.number}`;
    img.style.width = '420px';
    img.style.maxWidth = '100%';
    img.onload = () => {
        win.focus();
        win.print();
    };
    img.src = `${window.location.origin}${tableQrImageUrl(table.id, 'png')}`;
    win.document.body.append(title, hint, img);
    return true;
}

export function QrDialog({ open, onOpenChange, tableId }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                {open && tableId ? <QrContent tableId={tableId} onClose={() => onOpenChange(false)} /> : null}
            </DialogContent>
        </Dialog>
    );
}

function QrContent({ tableId, onClose }: { tableId: string; onClose: () => void }) {
    const table = useTable(tableId);
    const regenerate = useRegenerateTableQr();
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(timer);
    }, [copied]);

    if (table.isPending) {
        return (
            <>
                <DialogHeader>
                    <DialogTitle>QR de la mesa</DialogTitle>
                    <DialogDescription>Cargando datos de la mesa…</DialogDescription>
                </DialogHeader>
                <LoadingSkeleton rows={3} />
            </>
        );
    }

    if (table.isError) {
        return (
            <>
                <DialogHeader>
                    <DialogTitle>QR de la mesa</DialogTitle>
                    <DialogDescription>No se pudieron cargar los datos de la mesa.</DialogDescription>
                </DialogHeader>
                <ErrorMessage onRetry={() => void table.refetch()} />
            </>
        );
    }

    const data = table.data;
    const occupied = data.status === 'OCCUPIED';

    async function onCopy() {
        setActionError(null);
        const ok = await copyText(data.qrUrl);
        if (ok) setCopied(true);
        else setActionError('No pudimos copiar el enlace. Podés seleccionarlo y copiarlo manualmente.');
    }

    function onPrint() {
        setActionError(null);
        if (!printQr(data)) {
            setActionError('El navegador bloqueó la ventana de impresión. Permití las ventanas emergentes e intentá de nuevo.');
        }
    }

    async function onRegenerate() {
        setActionError(null);
        try {
            await regenerate.mutateAsync(data.id);
            setConfirmOpen(false);
        } catch (error) {
            setConfirmOpen(false);
            setActionError(
                error instanceof ApiError
                    ? error.message
                    : 'No pudimos regenerar el QR. Probá de nuevo en un momento.',
            );
        }
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle>
                    QR de la mesa {data.number}
                    {data.name ? ` · ${data.name}` : ''}
                </DialogTitle>
                <DialogDescription>
                    El cliente lo escanea desde el celular para abrir la página de la mesa.
                </DialogDescription>
            </DialogHeader>

            <div className="flex justify-center">
                <img
                    key={data.qrToken}
                    src={`${tableQrImageUrl(data.id, 'png')}&v=${encodeURIComponent(data.qrToken)}`}
                    alt={`QR de la mesa ${data.number}`}
                    className="size-56 rounded-lg border bg-white object-contain p-2"
                />
            </div>

            <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Enlace de la mesa</p>
                <p className="rounded-md bg-muted p-2 text-xs break-all">{data.qrUrl}</p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
                <Button variant="outline" asChild>
                    <a href={`${tableQrImageUrl(data.id, 'png')}&v=${encodeURIComponent(data.qrToken)}`} download={`mesa-${data.number}-qr.png`}>
                        <Download aria-hidden="true" />
                        Descargar PNG
                    </a>
                </Button>
                <Button variant="outline" asChild>
                    <a href={`${tableQrImageUrl(data.id, 'svg')}&v=${encodeURIComponent(data.qrToken)}`} download={`mesa-${data.number}-qr.svg`}>
                        <Download aria-hidden="true" />
                        Descargar SVG
                    </a>
                </Button>
                <Button variant="outline" onClick={() => void onCopy()}>
                    {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    {copied ? 'Enlace copiado' : 'Copiar enlace'}
                </Button>
                <Button variant="outline" onClick={onPrint}>
                    <Printer aria-hidden="true" />
                    Imprimir
                </Button>
            </div>

            <div className="space-y-2 rounded-lg border p-3">
                <Button
                    variant="outline"
                    className="w-full"
                    disabled={occupied || regenerate.isPending}
                    onClick={() => setConfirmOpen(true)}>
                    {regenerate.isPending ? (
                        <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                        <RefreshCw aria-hidden="true" />
                    )}
                    Regenerar QR
                </Button>
                <p className="text-xs text-muted-foreground">
                    {occupied
                        ? 'No se puede regenerar el QR mientras la mesa está ocupada. Primero liberá la mesa.'
                        : 'El QR actual y cualquier PIN pendiente dejan de funcionar. El nuevo se puede imprimir de nuevo.'}
                </p>
            </div>

            {actionError ? (
                <p role="alert" className="rounded-md bg-status-call/10 p-3 text-sm text-status-call">
                    {actionError}
                </p>
            ) : null}

            <div className="flex justify-end">
                <Button variant="outline" onClick={onClose}>
                    Cerrar
                </Button>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Regenerar QR"
                description={`El QR actual de la mesa ${data.number} deja de funcionar. ¿Querés generar uno nuevo?`}
                confirmLabel="Regenerar"
                destructive
                loading={regenerate.isPending}
                onConfirm={() => void onRegenerate()}
            />
        </>
    );
}
