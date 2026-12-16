'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { sessionKey } from '@/features/auth/use-session';
import { api } from '@/lib/api-client';
import type { EstablishmentDto, SessionDto } from '@/types/api';

export type UpdateEstablishmentValues = {
    name: string;
    timezone: string;
    logoUrl: string | null;
    brandColor: string | null;
};

export function useUpdateEstablishment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (values: UpdateEstablishmentValues) => api.patch<EstablishmentDto>('/establishment', values),
        // El nombre del local se ve en el header: se actualiza sin esperar otro pedido.
        onSuccess: (establishment) => {
            queryClient.setQueryData<SessionDto>(sessionKey, (old) => (old ? { ...old, establishment } : old));
        },
    });
}
