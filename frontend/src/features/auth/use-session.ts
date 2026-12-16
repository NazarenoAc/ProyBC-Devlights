'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { api } from '@/lib/api-client';
import type { SessionDto } from '@/types/api';

export const sessionKey = ['session'] as const;

// Usuario y local de la sesión actual. Si la cookie no sirve, responde 401.
export function useSession() {
    return useQuery({
        queryKey: sessionKey,
        queryFn: () => api.get<SessionDto>('/auth/me'),
        staleTime: 60_000,
    });
}

// Cierra la sesión y borra todo lo que quedó en caché para que no se mezcle con otro usuario.
export function useLogout() {
    const router = useRouter();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => api.post<void>('/auth/logout'),
        onSettled: () => {
            queryClient.clear();
            router.replace('/login');
        },
    });
}
