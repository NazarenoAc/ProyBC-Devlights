'use client';

import { Wifi, WifiOff } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useSocketStatus } from '@/providers/socket-provider';

// «En tiempo real» / «Desconectado». If it is off, the screens keep asking the server every few seconds.
export function ConnectionStatus({ className }: { className?: string }) {
    const status = useSocketStatus();
    const connected = status === 'connected';
    const label = connected ? 'En tiempo real' : status === 'connecting' ? 'Conectando…' : 'Desconectado';
    const Icon = connected ? Wifi : WifiOff;
    return (
        <span
            role="status"
            title={label}
            className={cn(
                'flex items-center gap-1 text-xs font-medium',
                connected ? 'text-status-available' : 'text-status-call',
                className,
            )}>
            <Icon className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
            <span className="sr-only sm:hidden">{label}</span>
        </span>
    );
}
