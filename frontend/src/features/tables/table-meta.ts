import { Ban, CheckCircle2, Clock, type LucideIcon } from 'lucide-react';

import type { TableStatus } from '@/types/api';

// Every status is shown with icon, text and color: never color alone.
export const TABLE_STATUS_META: Record<
    TableStatus,
    { label: string; icon: LucideIcon; badge: string; border: string; iconBox: string }
> = {
    AVAILABLE: {
        label: 'Disponible',
        icon: CheckCircle2,
        badge: 'bg-status-available/10 text-status-available',
        border: 'border-l-status-available',
        iconBox: 'bg-status-available/10 text-status-available',
    },
    OCCUPIED: {
        label: 'Ocupada',
        icon: Clock,
        badge: 'bg-status-occupied/15 text-status-occupied',
        border: 'border-l-status-occupied',
        iconBox: 'bg-status-occupied/15 text-status-occupied',
    },
    INACTIVE: {
        label: 'Inactiva',
        icon: Ban,
        badge: 'bg-status-inactive/10 text-status-inactive',
        border: 'border-l-status-inactive',
        iconBox: 'bg-status-inactive/10 text-status-inactive',
    },
};

export const TABLE_STATUS_OPTIONS: { value: TableStatus | ''; label: string }[] = [
    { value: '', label: 'Todos los estados' },
    { value: 'AVAILABLE', label: 'Disponibles' },
    { value: 'OCCUPIED', label: 'Ocupadas' },
    { value: 'INACTIVE', label: 'Inactivas' },
];

// Elapsed time since a moment, for the occupancy counter of a table.
export function formatElapsed(fromIso: string, nowMs: number): string {
    const totalSeconds = Math.max(0, Math.floor((nowMs - new Date(fromIso).getTime()) / 1000));
    if (totalSeconds < 60) return `${totalSeconds} s`;
    const minutes = Math.floor(totalSeconds / 60);
    if (minutes < 60) return `${minutes} min ${totalSeconds % 60} s`;
    const hours = Math.floor(minutes / 60);
    return `${hours} h ${minutes % 60} min`;
}

export function formatDateTime(iso: string | null, timeZone?: string): string {
    if (!iso) return '—';
    return new Intl.DateTimeFormat('es-AR', {
        dateStyle: 'short',
        timeStyle: 'short',
        ...(timeZone ? { timeZone } : {}),
    }).format(new Date(iso));
}

export function formatTime(iso: string | null, timeZone?: string): string {
    if (!iso) return '—';
    return new Intl.DateTimeFormat('es-AR', {
        timeStyle: 'short',
        hour12: false,
        ...(timeZone ? { timeZone } : {}),
    }).format(new Date(iso));
}

export function openingSourceLabel(source: 'QR' | 'STAFF'): string {
    return source === 'QR' ? 'Ingreso con PIN' : 'Apertura manual';
}
