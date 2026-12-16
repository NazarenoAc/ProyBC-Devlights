'use client';

import { useMemo } from 'react';

import type { StaffServiceRequest, ServiceRequestType } from './types';
import { useOpenRequests } from './use-service-requests';

// The open requests grouped by table. A call and a bill request of the same table can coexist.
export function useOpenRequestsByTable() {
    const query = useOpenRequests();
    const byTable = useMemo(() => {
        const map = new Map<string, Partial<Record<ServiceRequestType, StaffServiceRequest>>>();
        for (const request of query.data?.items ?? []) {
            map.set(request.tableId, { ...map.get(request.tableId), [request.type]: request });
        }
        return map;
    }, [query.data]);
    return { ...query, byTable };
}
