'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { Paginated, TableDto, TableStatus } from '@/types/api';

export const TABLES_KEY = ['tables'] as const;
export const TABLES_PAGE_SIZE = 12;

export type TableFilters = {
    page: number;
    search: string;
    sector: string;
    status: TableStatus | '';
};

export type CreateTableValues = {
    number: number;
    capacity: number;
    name?: string;
    sector?: string;
};

export type UpdateTableValues = Partial<CreateTableValues> & { isActive?: boolean };

function invalidateTableData(queryClient: ReturnType<typeof useQueryClient>) {
    void queryClient.invalidateQueries({ queryKey: TABLES_KEY });
    void queryClient.invalidateQueries({ queryKey: ['table-sessions'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
}

export function buildTablesQuery(filters: TableFilters): string {
    const params = new URLSearchParams({
        page: String(filters.page),
        limit: String(TABLES_PAGE_SIZE),
    });
    if (filters.search.trim()) params.set('search', filters.search.trim());
    if (filters.sector.trim()) params.set('sector', filters.sector.trim());
    if (filters.status) params.set('status', filters.status);
    return params.toString();
}

export function useTables(filters: TableFilters) {
    return useQuery({
        queryKey: [...TABLES_KEY, 'list', filters],
        queryFn: () => api.get<Paginated<TableDto>>(`/tables?${buildTablesQuery(filters)}`),
        placeholderData: keepPreviousData,
        // Backup for events that may be lost: the server stays the source of truth.
        refetchInterval: 20_000,
    });
}

// Sectors already used by the establishment, for the filter of the tables screen.
export function useTableSectors() {
    return useQuery({
        queryKey: [...TABLES_KEY, 'sectors'],
        queryFn: async () => {
            const data = await api.get<Paginated<TableDto>>('/tables?page=1&limit=100');
            const sectors = new Set<string>();
            for (const table of data.items) {
                if (table.sector) sectors.add(table.sector);
            }
            return [...sectors].sort((a, b) => a.localeCompare(b, 'es'));
        },
        staleTime: 60_000,
    });
}

export function useTable(tableId: string | null) {
    return useQuery({
        queryKey: [...TABLES_KEY, 'detail', tableId],
        queryFn: () => api.get<TableDto>(`/tables/${tableId}`),
        enabled: tableId !== null,
        refetchInterval: 20_000,
    });
}

export function useCreateTable() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (values: CreateTableValues) => api.post<TableDto>('/tables', values),
        onSuccess: () => invalidateTableData(queryClient),
    });
}

export function useUpdateTable() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...values }: UpdateTableValues & { id: string }) =>
            api.patch<TableDto>(`/tables/${id}`, values),
        onSuccess: (table) => {
            queryClient.setQueryData([...TABLES_KEY, 'detail', table.id], table);
            return invalidateTableData(queryClient);
        },
    });
}

export function useArchiveTable() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.delete<void>(`/tables/${id}`),
        onSuccess: () => invalidateTableData(queryClient),
    });
}

export function useRegenerateTableQr() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.post<TableDto>(`/tables/${id}/qr/regenerate`),
        onSuccess: (table) => {
            queryClient.setQueryData([...TABLES_KEY, 'detail', table.id], table);
            return invalidateTableData(queryClient);
        },
    });
}

export function tableQrImageUrl(tableId: string, format: 'png' | 'svg'): string {
    return `/api/v1/tables/${tableId}/qr?format=${format}`;
}
