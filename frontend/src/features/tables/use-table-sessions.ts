'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SERVICE_REQUESTS_KEY } from '@/features/service-requests/use-service-requests';
import { api } from '@/lib/api-client';
import type { Paginated, TableAdmissionDto, TableSessionDto } from '@/types/api';

import { TABLES_KEY } from './use-tables';

export const SESSIONS_KEY = ['table-sessions'] as const;
export const SESSIONS_PAGE_SIZE = 5;

function invalidateTableData(queryClient: ReturnType<typeof useQueryClient>) {
    void queryClient.invalidateQueries({ queryKey: TABLES_KEY });
    void queryClient.invalidateQueries({ queryKey: SESSIONS_KEY });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
}

export function useTableSessions(tableId: string | null, page: number) {
    return useQuery({
        queryKey: [...SESSIONS_KEY, tableId, page],
        queryFn: () =>
            api.get<Paginated<TableSessionDto>>(
                `/tables/${tableId}/sessions?page=${page}&limit=${SESSIONS_PAGE_SIZE}`,
            ),
        enabled: tableId !== null,
        placeholderData: keepPreviousData,
    });
}

export function useOpenSession(tableId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (guestCount?: number) =>
            api.post<TableSessionDto>(
                `/tables/${tableId}/sessions`,
                guestCount !== undefined ? { guestCount } : {},
            ),
        onSuccess: () => invalidateTableData(queryClient),
    });
}

export function useCloseSession() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (sessionId: string) => api.post<TableSessionDto>(`/table-sessions/${sessionId}/close`),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: SERVICE_REQUESTS_KEY });
            return invalidateTableData(queryClient);
        },
    });
}

export function useIssueAdmission(tableId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => api.post<TableAdmissionDto>(`/tables/${tableId}/admissions`),
        onSuccess: () => invalidateTableData(queryClient),
    });
}
