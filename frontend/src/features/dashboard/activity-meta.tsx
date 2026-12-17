import {
    Bell,
    CheckCircle2,
    DoorClosed,
    DoorOpen,
    Receipt,
    Send,
    XCircle,
    type LucideIcon,
} from 'lucide-react';

import { TYPE_META } from '@/features/service-requests/request-meta';
import type { ActivityAction, DashboardActivityItem } from '@/types/api';

type ActivityMeta = { label: string; icon: LucideIcon; iconBox: string };

// Each event is shown with icon, text and color, never color alone.
export function activityMeta(item: DashboardActivityItem): ActivityMeta {
    const table = item.tableNumber !== null ? `Mesa ${item.tableNumber}` : 'Mesa';
    const requestType = item.requestType ? TYPE_META[item.requestType] : null;
    const requestLabel = requestType?.label ?? 'Solicitud';

    const action: ActivityAction = item.action;
    switch (action) {
        case 'table-session.opened':
            return { label: `${table} ocupada`, icon: DoorOpen, iconBox: 'bg-status-occupied/15 text-status-occupied' };
        case 'table-session.closed':
            return { label: `${table} liberada`, icon: DoorClosed, iconBox: 'bg-status-available/10 text-status-available' };
        case 'service-request.created':
            return {
                label: `${table} · ${requestLabel}`,
                icon: item.requestType === 'REQUEST_BILL' ? Receipt : Bell,
                iconBox:
                    item.requestType === 'REQUEST_BILL'
                        ? 'bg-status-bill/10 text-status-bill'
                        : 'bg-status-call/10 text-status-call',
            };
        case 'service-request.accepted':
            return { label: `${table} · ${requestLabel} en curso`, icon: Send, iconBox: 'bg-status-progress/10 text-status-progress' };
        case 'service-request.resolved':
            return {
                label: `${table} · ${requestLabel} atendida`,
                icon: CheckCircle2,
                iconBox: 'bg-status-available/10 text-status-available',
            };
        case 'service-request.cancelled':
            return {
                label: `${table} · ${requestLabel} cancelada`,
                icon: XCircle,
                iconBox: 'bg-status-inactive/10 text-status-inactive',
            };
    }
}

export function formatActivityDate(iso: string | null, timeZone?: string): string {
    if (!iso) return '—';
    return new Intl.DateTimeFormat('es-AR', {
        dateStyle: 'short',
        timeStyle: 'short',
        ...(timeZone ? { timeZone } : {}),
    }).format(new Date(iso));
}
