'use client';

import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { sessionKey } from '@/features/auth/use-session';
import { SERVICE_REQUESTS_KEY } from '@/features/service-requests/use-service-requests';
import { createSocket } from '@/lib/socket';

export type SocketStatus = 'connecting' | 'connected' | 'disconnected';

const SocketStatusContext = createContext<SocketStatus>('connecting');

export function useSocketStatus(): SocketStatus {
    return useContext(SocketStatusContext);
}

// The cashier's real-time connection. The events only say "something changed": the screens ask
// the server again, so MongoDB stays the source of truth and nothing is applied twice.
export function SocketProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const [status, setStatus] = useState<SocketStatus>('connecting');

    useEffect(() => {
        const socket = createSocket({ role: 'staff' });
        let connectedBefore = false;

        function refreshOperation() {
            void queryClient.invalidateQueries({ queryKey: SERVICE_REQUESTS_KEY });
            // Indicators and recent activity of the dashboard.
            void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            // Screens of tables and sessions use these prefixes.
            void queryClient.invalidateQueries({ queryKey: ['tables'] });
            void queryClient.invalidateQueries({ queryKey: ['table-sessions'] });
        }

        socket.on('connect', () => {
            setStatus('connected');
            // After a reconnection, what happened in the meantime is recovered from the server.
            if (connectedBefore) void queryClient.invalidateQueries();
            connectedBefore = true;
        });
        socket.on('disconnect', () => setStatus('disconnected'));
        socket.on('connect_error', (error) => {
            setStatus('disconnected');
            // The server rejected the credential: the session probably expired.
            if (error.message === 'unauthorized') void queryClient.invalidateQueries({ queryKey: sessionKey });
        });

        socket.on('service-request:created', refreshOperation);
        socket.on('service-request:updated', refreshOperation);
        socket.on('table-session:opened', refreshOperation);
        socket.on('table-session:closed', refreshOperation);
        socket.on('table:updated', refreshOperation);
        socket.on('bill:updated', refreshOperation);

        return () => {
            socket.close();
        };
    }, [queryClient]);

    return <SocketStatusContext.Provider value={status}>{children}</SocketStatusContext.Provider>;
}
