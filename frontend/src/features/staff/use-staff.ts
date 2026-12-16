'use client';

import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { Paginated, UserDto, UserRole } from '@/types/api';

export const STAFF_PAGE_SIZE = 20;

export type CreateUserValues = { name: string; email: string; password: string; role: UserRole };
export type UpdateUserValues = { name?: string; role?: UserRole; isActive?: boolean; password?: string };

export function useStaff(page: number) {
    return useQuery({
        queryKey: ['users', page],
        queryFn: () => api.get<Paginated<UserDto>>(`/users?page=${page}&limit=${STAFF_PAGE_SIZE}`),
        placeholderData: keepPreviousData,
    });
}

export function useCreateUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (values: CreateUserValues) => api.post<UserDto>('/users', values),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    });
}

export function useUpdateUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...values }: UpdateUserValues & { id: string }) =>
            api.patch<UserDto>(`/users/${id}`, values),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    });
}
