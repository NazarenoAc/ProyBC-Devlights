'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { customerSessionKey } from '@/features/table-sessions/use-customer-session';
import { ApiError, api } from '@/lib/api-client';
import { createSocket } from '@/lib/socket';

import type { CustomerServiceRequest, ServiceRequestType } from '../types';

type CurrentRequests = { requests: Record<ServiceRequestType, CustomerServiceRequest | null> };

export function customerRequestsKey(qrToken: string) {
    return ['customer-requests', qrToken] as const;
}

function requestsPath(qrToken: string) {
    return `/public/tables/${encodeURIComponent(qrToken)}/service-requests`;
}

// What this table asked for and how each request is going, as confirmed by the server.
// Only while this phone has a valid session (`enabled`). It follows the real-time events of its
// session and asks again every 15 seconds in case one is lost.
export function useCustomerRequests(qrToken: string, enabled: boolean) {
    const queryClient = useQueryClient();
    const key = customerRequestsKey(qrToken);

    const query = useQuery({
        queryKey: key,
        queryFn: () => api.get<CurrentRequests>(`${requestsPath(qrToken)}/current`),
        enabled,
        refetchInterval: 15_000,
    });

    // The session ended (the table was freed): this phone has to enter with the PIN again.
    const expired = query.error instanceof ApiError && query.error.status === 401;
    useEffect(() => {
        if (expired) void queryClient.invalidateQueries({ queryKey: customerSessionKey(qrToken) });
    }, [expired, queryClient, qrToken]);

    useEffect(() => {
        if (!enabled) return;
        const socket = createSocket({ role: 'customer', qrToken });
        let connectedBefore = false;

        const refresh = () => void queryClient.invalidateQueries({ queryKey: key });
        socket.on('connect', () => {
            if (connectedBefore) refresh();
            connectedBefore = true;
        });
        socket.on('service-request:updated', refresh);
        socket.on('bill:updated', () => void queryClient.invalidateQueries({ queryKey: ['customer-bill', qrToken] }));
        socket.on('connect_error', (error) => {
            if (error.message === 'unauthorized') {
                void queryClient.invalidateQueries({ queryKey: customerSessionKey(qrToken) });
            }
        });

        return () => {
            socket.close();
        };
        // `key` is derived from qrToken.
    }, [enabled, qrToken, queryClient]);

    return query;
}

// Presses a button. Nothing is shown as sent until the server answers.
export function useCreateCustomerRequest(qrToken: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (type: ServiceRequestType) => api.post<CustomerServiceRequest>(requestsPath(qrToken), { type }),
        onSuccess: (request) => {
            queryClient.setQueryData<CurrentRequests>(customerRequestsKey(qrToken), (old) => ({
                requests: { CALL_WAITER: null, REQUEST_BILL: null, ...old?.requests, [request.type]: request },
            }));
            void queryClient.invalidateQueries({ queryKey: customerRequestsKey(qrToken) });
        },
        onError: (error) => {
            if (error instanceof ApiError && error.status === 401) {
                void queryClient.invalidateQueries({ queryKey: customerSessionKey(qrToken) });
            }
        },
    });
}
