'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

import { STATUS_META, TYPE_META } from './request-meta';
import type { ServiceRequestType } from './types';
import { useOpenRequestsByTable } from './use-requests-by-table';

const ORDER: ServiceRequestType[] = ['CALL_WAITER', 'REQUEST_BILL'];

// For the table card in the cashier's panel: «Llamado al mozo» and «Cuenta solicitada», together if
// both are open, and without hiding the occupancy state. Renders nothing if the table has none.
export function TableRequestBadges({ tableId }: { tableId: string }) {
    const { byTable } = useOpenRequestsByTable();
    const open = byTable.get(tableId);
    if (!open) return null;

    return (
        <div className="flex flex-wrap gap-1">
            {ORDER.map((type) => {
                const request = open[type];
                if (!request) return null;
                const meta = TYPE_META[type];
                return (
                    <Badge key={type} className={cn('h-auto py-0.5', meta.badge)}>
                        <meta.icon aria-hidden="true" />
                        {meta.label}
                        <span className="font-normal">· {STATUS_META[request.status].label}</span>
                    </Badge>
                );
            })}
        </div>
    );
}
