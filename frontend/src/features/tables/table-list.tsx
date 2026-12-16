'use client';

import { Clock, Pencil, QrCode } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { TableRequestBadges } from '@/features/service-requests/table-request-badges';
import type { TableDto } from '@/types/api';

import { formatElapsed } from './table-meta';
import { TableStatusBadge } from './table-status-badge';

type Props = {
    tables: TableDto[];
    now: number;
    onOpen: (table: TableDto) => void;
    onEdit: (table: TableDto) => void;
    onQr: (table: TableDto) => void;
};

export function TableList({ tables, now, onOpen, onEdit, onQr }: Props) {
    return (
        <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
            <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/50 text-xs text-muted-foreground uppercase">
                    <tr>
                        <th className="px-4 py-3 font-medium">Mesa</th>
                        <th className="px-4 py-3 font-medium">Capacidad</th>
                        <th className="hidden px-4 py-3 font-medium sm:table-cell">Sector</th>
                        <th className="px-4 py-3 font-medium">Estado</th>
                        <th className="px-4 py-3 font-medium">Atención</th>
                        <th className="px-4 py-3 text-right font-medium">Acciones</th>
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {tables.map((table) => (
                        <tr key={table.id} className="align-top">
                            <td className="px-4 py-3">
                                <button
                                    type="button"
                                    onClick={() => onOpen(table)}
                                    className="text-left font-semibold hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                                    Mesa {table.number}
                                    {table.name ? (
                                        <span className="block text-xs font-normal text-muted-foreground">
                                            {table.name}
                                        </span>
                                    ) : null}
                                </button>
                            </td>
                            <td className="px-4 py-3">{table.capacity}</td>
                            <td className="hidden px-4 py-3 sm:table-cell">{table.sector ?? '—'}</td>
                            <td className="px-4 py-3">
                                <TableStatusBadge status={table.status} />
                                {table.activeSession ? (
                                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-status-occupied">
                                        <Clock className="size-3" aria-hidden="true" />
                                        Hace {formatElapsed(table.activeSession.openedAt, now)}
                                        {table.activeSession.guestCount !== null
                                            ? ` · ${table.activeSession.guestCount} comensales`
                                            : ''}
                                    </p>
                                ) : null}
                            </td>
                            <td className="px-4 py-3">
                                <TableRequestBadges tableId={table.id} />
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex justify-end gap-2">
                                    <Button variant="outline" size="sm" onClick={() => onQr(table)}>
                                        <QrCode aria-hidden="true" />
                                        QR
                                    </Button>
                                    <Button variant="outline" size="sm" onClick={() => onEdit(table)}>
                                        <Pencil aria-hidden="true" />
                                        Editar
                                    </Button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
