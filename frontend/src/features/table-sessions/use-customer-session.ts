'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

type CustomerSession = { authorized: boolean };

// Invalidate this key when a private action answers 401 (for example, the table was freed).
export function customerSessionKey(qrToken: string) {
    return ['customer-session', qrToken] as const;
}

function tablePath(qrToken: string) {
    return `/public/tables/${encodeURIComponent(qrToken)}`;
}

// Whether this phone already entered the table with the PIN. Asking never occupies the table.
export function useCustomerSession(qrToken: string) {
    return useQuery({
        queryKey: customerSessionKey(qrToken),
        queryFn: () => api.get<CustomerSession>(`${tablePath(qrToken)}/session`),
    });
}

// Sends the PIN. The server answers with an HttpOnly cookie; the page never sees the credential.
export function useJoinTable(qrToken: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (pin: string) => api.post<CustomerSession>(`${tablePath(qrToken)}/join`, { pin }),
        onSuccess: () => {
            queryClient.setQueryData<CustomerSession>(customerSessionKey(qrToken), { authorized: true });
        },
    });
}
