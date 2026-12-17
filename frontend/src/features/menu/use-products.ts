'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { Paginated } from '@/types/api';

export type Product = {
    id: string;
    categoryId: string;
    name: string;
    description: string | null;
    priceMinor: number;
    imageUrl: string | null;
    isPublished: boolean;
    isAvailable: boolean;
};

export type ProductValues = {
    categoryId: string;
    name: string;
    description: string;
    priceMinor: number;
    imageUrl: string;
    isPublished: boolean;
    isAvailable: boolean;
};

export const PRODUCTS_PAGE_SIZE = 20;
const productsKey = ['products'] as const;

export function useProducts(categoryId: string, page: number) {
    const filter = categoryId ? `&categoryId=${categoryId}` : '';
    return useQuery({
        queryKey: [...productsKey, categoryId, page],
        queryFn: () => api.get<Paginated<Product>>(`/products?page=${page}&limit=${PRODUCTS_PAGE_SIZE}${filter}`),
        placeholderData: keepPreviousData,
    });
}

export function useSaveProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...values }: Partial<ProductValues> & { id?: string }) =>
            id ? api.patch<Product>(`/products/${id}`, values) : api.post<Product>('/products', values),
        onSettled: () => queryClient.invalidateQueries({ queryKey: productsKey }),
    });
}

export function useArchiveProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.delete<void>(`/products/${id}`),
        onSettled: () => queryClient.invalidateQueries({ queryKey: productsKey }),
    });
}
