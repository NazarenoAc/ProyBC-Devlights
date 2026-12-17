'use client';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { DashboardActivityItem, Paginated } from '@/types/api';

export const ACTIVITY_PAGE_SIZE = 10;

// Recent activity of the establishment: session openings/closures and attention requests.
// The socket events invalidate this query; it also refreshes every 30 seconds as a backup.
export function useDashboardActivity(limit = ACTIVITY_PAGE_SIZE) {
    return useQuery({
        queryKey: ['dashboard', 'activity', limit],
        queryFn: () =>
            api.get<Paginated<DashboardActivityItem>>(`/dashboard/activity?page=1&limit=${limit}`),
        refetchInterval: 30_000,
    });
}
