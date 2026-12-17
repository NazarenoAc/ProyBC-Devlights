'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api-client';
import { formatARS } from '@/lib/format';
import { cn } from '@/lib/utils';

type MenuProduct = {
    id: string;
    name: string;
    description: string | null;
    priceMinor: number;
    imageUrl: string | null;
    isAvailable: boolean;
};

type Menu = { categories: { id: string; name: string; products: MenuProduct[] }[] };

// La carta publicada. Es pública: no pide PIN ni avisa nada a la caja.
export function CustomerMenu({ qrToken }: { qrToken: string }) {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const menu = useQuery({
        queryKey: ['public-menu', qrToken],
        queryFn: () => api.get<Menu>(`/public/tables/${encodeURIComponent(qrToken)}/menu`),
        // Para que un cambio de precio o disponibilidad se vea sin recargar.
        refetchInterval: 60_000,
    });

    if (menu.isPending) {
        return (
            <div className="mx-auto max-w-md p-4">
                <LoadingSkeleton rows={4} />
            </div>
        );
    }
    // Si ya había una carta cargada, un fallo al actualizar no la borra.
    if (!menu.data) {
        return (
            <div className="mx-auto max-w-md p-4">
                <ErrorMessage message="No pudimos cargar la carta." onRetry={() => void menu.refetch()} />
            </div>
        );
    }

    const { categories } = menu.data;
    const current = categories.find((category) => category.id === selectedId) ?? categories[0];

    if (!current) {
        return (
            <div className="mx-auto max-w-md p-4">
                <EmptyState title="La carta todavía no tiene productos" />
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-md">
            <nav aria-label="Categorías" className="sticky top-0 z-10 flex gap-2 overflow-x-auto border-b bg-white p-3">
                {categories.map((category) => (
                    <button
                        key={category.id}
                        type="button"
                        aria-pressed={category.id === current.id}
                        onClick={() => setSelectedId(category.id)}
                        className={cn(
                            'shrink-0 rounded-full border px-4 py-2 text-sm font-medium',
                            category.id === current.id ? 'border-brand-600 bg-brand-600 text-white' : 'bg-white',
                        )}>
                        {category.name}
                    </button>
                ))}
            </nav>

            <ul className="space-y-3 p-4" aria-label={current.name}>
                {current.products.map((product) => (
                    <li key={product.id} className="flex gap-3 rounded-xl border bg-white p-3">
                        {product.imageUrl ? (
                            <img
                                src={product.imageUrl}
                                alt=""
                                loading="lazy"
                                className="size-20 shrink-0 rounded-lg object-cover"
                            />
                        ) : null}
                        <div className="min-w-0 flex-1 space-y-1">
                            <h2 className="font-semibold">{product.name}</h2>
                            {product.description ? (
                                <p className="text-sm text-muted-foreground">{product.description}</p>
                            ) : null}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-bold tabular-nums">{formatARS(product.priceMinor)}</p>
                                {!product.isAvailable ? <Badge variant="outline">No disponible</Badge> : null}
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
