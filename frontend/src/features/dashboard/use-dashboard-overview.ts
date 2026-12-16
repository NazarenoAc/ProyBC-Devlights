'use client';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { DashboardOverview } from '@/types/api';

export const overviewKey = ['dashboard', 'overview'] as const;

export function useDashboardOverview() {
    return useQuery({
        queryKey: overviewKey,
        queryFn: () => api.get<DashboardOverview>('/dashboard/overview'),
    });
}
