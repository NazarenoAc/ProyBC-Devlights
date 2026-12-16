import { Bell, Receipt, type LucideIcon } from 'lucide-react';

import type { ServiceRequestStatus, ServiceRequestType } from './types';

// Every state is shown with icon, text and color: never color alone.
export const TYPE_META: Record<
    ServiceRequestType,
    { label: string; icon: LucideIcon; iconBox: string; badge: string }
> = {
    CALL_WAITER: {
        label: 'Llamado al mozo',
        icon: Bell,
        iconBox: 'bg-status-call/10 text-status-call',
        badge: 'bg-status-call/10 text-status-call',
    },
    REQUEST_BILL: {
        label: 'Cuenta solicitada',
        icon: Receipt,
        iconBox: 'bg-status-bill/10 text-status-bill',
        badge: 'bg-status-bill/10 text-status-bill',
    },
};

export const STATUS_META: Record<ServiceRequestStatus, { label: string; badge: string }> = {
    PENDING: { label: 'Pendiente', badge: 'bg-status-occupied/15 text-status-occupied' },
    IN_PROGRESS: { label: 'En curso', badge: 'bg-status-progress/10 text-status-progress' },
    RESOLVED: { label: 'Atendida', badge: 'bg-status-available/10 text-status-available' },
    CANCELLED: { label: 'Cancelada', badge: 'bg-status-inactive/10 text-status-inactive' },
};

// After this many seconds without being sent to the waiter, a pending request is highlighted.
export const DELAY_THRESHOLD_SECONDS = 60;

export function formatWait(totalSeconds: number): string {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    if (seconds < 60) return `${seconds} s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ${seconds % 60} s`;
    return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
