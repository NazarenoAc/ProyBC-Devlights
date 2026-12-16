'use client';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { DashboardOverview } from '@/types/api';

export const overviewKey = ['dashboard', 'overview'] as const;

export function useDashboardOverview() {
    return useQuery({
        queryKey: overviewKey,
        queryFn: () => api.get<DashboardOverview>('/dashboard/overview'),
        // Backup for events that may be lost: the server stays the source of truth.
        refetchInterval: 30_000,
    });
}
