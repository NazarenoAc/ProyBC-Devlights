'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { Paginated } from '@/types/api';

import type { StaffServiceRequest } from './types';

export const SERVICE_REQUESTS_KEY = ['service-requests'] as const;
export const openRequestsKey = [...SERVICE_REQUESTS_KEY, 'open'] as const;

// The requests the cashier has to attend now, the oldest first. Besides the real-time events it
// asks again every 30 seconds, in case an event was lost.
export function useOpenRequests() {
    return useQuery({
        queryKey: openRequestsKey,
        queryFn: () => api.get<Paginated<StaffServiceRequest>>('/service-requests?scope=open&limit=100'),
        refetchInterval: 30_000,
        refetchIntervalInBackground: true,
    });
}

export function useAcceptRequest() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.post<StaffServiceRequest>(`/service-requests/${id}/accept`),
        onSettled: () => queryClient.invalidateQueries({ queryKey: SERVICE_REQUESTS_KEY }),
    });
}

export function useResolveRequest() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.post<StaffServiceRequest>(`/service-requests/${id}/resolve`),
        onSettled: () => queryClient.invalidateQueries({ queryKey: SERVICE_REQUESTS_KEY }),
    });
}

export function useCancelRequest() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, reason }: { id: string; reason: string }) =>
            api.post<StaffServiceRequest>(`/service-requests/${id}/cancel`, { reason }),
        onSettled: () => queryClient.invalidateQueries({ queryKey: SERVICE_REQUESTS_KEY }),
    });
}
