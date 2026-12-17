'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { Paginated } from '@/types/api';

export type Category = { id: string; name: string; sortOrder: number; isPublished: boolean };
export type CategoryValues = { name: string; sortOrder: number; isPublished: boolean };

const categoriesKey = ['categories'] as const;

export function useCategories() {
    return useQuery({
        queryKey: categoriesKey,
        queryFn: () => api.get<Paginated<Category>>('/categories?limit=100'),
    });
}

export function useSaveCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...values }: Partial<CategoryValues> & { id?: string }) =>
            id ? api.patch<Category>(`/categories/${id}`, values) : api.post<Category>('/categories', values),
        onSettled: () => queryClient.invalidateQueries({ queryKey: categoriesKey }),
    });
}

export function useArchiveCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.delete<void>(`/categories/${id}`),
        onSettled: () => queryClient.invalidateQueries({ queryKey: categoriesKey }),
    });
}
