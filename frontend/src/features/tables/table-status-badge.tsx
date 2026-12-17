'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { TableStatus } from '@/types/api';

import { TABLE_STATUS_META } from './table-meta';

export function TableStatusBadge({ status, className }: { status: TableStatus; className?: string }) {
    const meta = TABLE_STATUS_META[status];
    return (
        <Badge className={cn('h-auto gap-1 px-2 py-1', meta.badge, className)}>
            <meta.icon aria-hidden="true" />
            {meta.label}
        </Badge>
    );
}
