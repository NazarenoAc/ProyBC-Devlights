'use client';

import { Clock, MapPin, Pencil, QrCode, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { TableRequestBadges } from '@/features/service-requests/table-request-badges';
import { cn } from '@/lib/utils';
import type { TableDto } from '@/types/api';

import { formatElapsed, TABLE_STATUS_META } from './table-meta';
import { TableStatusBadge } from './table-status-badge';

type Props = {
    table: TableDto;
    now: number;
    onOpen: (table: TableDto) => void;
    onEdit: (table: TableDto) => void;
    onQr: (table: TableDto) => void;
};

export function TableCard({ table, now, onOpen, onEdit, onQr }: Props) {
    const meta = TABLE_STATUS_META[table.status];
    const active = table.activeSession;

    return (
        <article
            className={cn(
                'flex flex-col rounded-xl border border-l-4 bg-white shadow-sm transition-shadow hover:shadow-md',
                meta.border,
            )}>
            <button
                type="button"
                onClick={() => onOpen(table)}
                aria-label={`Abrir detalle de la mesa ${table.number}${table.name ? `, ${table.name}` : ''}`}
                className="flex flex-1 flex-col gap-3 rounded-t-xl p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="text-2xl leading-none font-bold">Mesa {table.number}</p>
                        {table.name ? <p className="mt-1 truncate text-sm text-muted-foreground">{table.name}</p> : null}
                    </div>
                    <TableStatusBadge status={table.status} />
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                        <Users className="size-4" aria-hidden="true" />
                        {table.capacity} {table.capacity === 1 ? 'persona' : 'personas'}
                    </span>
                    {table.sector ? (
                        <span className="inline-flex items-center gap-1">
                            <MapPin className="size-4" aria-hidden="true" />
                            {table.sector}
                        </span>
                    ) : null}
                </div>

                {active ? (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-status-occupied">
                        <span className="inline-flex items-center gap-1">
                            <Clock className="size-4" aria-hidden="true" />
                            Hace {formatElapsed(active.openedAt, now)}
                        </span>
                        {active.guestCount !== null ? (
                            <span>
                                {active.guestCount} {active.guestCount === 1 ? 'comensal' : 'comensales'}
                            </span>
                        ) : null}
                    </div>
                ) : null}

                <TableRequestBadges tableId={table.id} />
            </button>

            <div className="flex items-center justify-end gap-2 border-t px-3 py-2">
                <Button variant="outline" size="sm" onClick={() => onQr(table)}>
                    <QrCode aria-hidden="true" />
                    QR
                </Button>
                <Button variant="outline" size="sm" onClick={() => onEdit(table)}>
                    <Pencil aria-hidden="true" />
                    Editar
                </Button>
            </div>
        </article>
    );
}
