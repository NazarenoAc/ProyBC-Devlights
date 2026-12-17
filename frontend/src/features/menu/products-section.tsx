'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ApiError } from '@/lib/api-client';
import { formatARS } from '@/lib/format';

import { ProductFormDialog } from './product-form-dialog';
import { useCategories } from './use-categories';
import { PRODUCTS_PAGE_SIZE, useArchiveProduct, useProducts, useSaveProduct, type Product } from './use-products';

export function ProductsSection() {
    const [categoryId, setCategoryId] = useState('');
    const [page, setPage] = useState(1);
    const categories = useCategories().data?.items ?? [];
    // Si se archivó la categoría elegida, se vuelve a mostrar todo.
    const selected = categories.some((category) => category.id === categoryId) ? categoryId : '';
    const products = useProducts(selected, page);
    const save = useSaveProduct();
    const archive = useArchiveProduct();

    const [editing, setEditing] = useState<Product | null | undefined>(undefined);
    const [archiving, setArchiving] = useState<Product | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const items = products.data?.items ?? [];
    const totalPages = Math.max(1, Math.ceil((products.data?.total ?? 0) / PRODUCTS_PAGE_SIZE));
    const categoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? '';

    async function run(action: () => Promise<unknown>) {
        setActionError(null);
        try {
            await action();
        } catch (error) {
            setActionError(error instanceof ApiError ? error.message : 'No pudimos completar la acción.');
        }
    }

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">Productos</h3>
                <div className="flex gap-2">
                    <select
                        aria-label="Filtrar por categoría"
                        className="h-8 rounded-lg border border-input bg-white px-2.5 text-sm"
                        value={selected}
                        onChange={(event) => {
                            setCategoryId(event.target.value);
                            setPage(1);
                        }}>
                        <option value="">Todas las categorías</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                    <Button disabled={categories.length === 0} onClick={() => setEditing(null)}>
                        <Plus aria-hidden="true" />
                        Nuevo producto
                    </Button>
                </div>
            </div>

            {actionError ? (
                <p role="alert" className="rounded-lg bg-status-call/10 p-3 text-sm text-status-call">
                    {actionError}
                </p>
            ) : null}
            {products.isPending ? <LoadingSkeleton /> : null}
            {products.isError ? <ErrorMessage onRetry={() => void products.refetch()} /> : null}
            {products.data && items.length === 0 ? <EmptyState title="Todavía no hay productos" /> : null}

            {items.length > 0 ? (
                <ul className="divide-y rounded-xl border bg-white">
                    {items.map((product) => (
                        <li key={product.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                            <div>
                                <p className="font-medium">{product.name}</p>
                                <p className="text-sm text-muted-foreground">{categoryName(product.categoryId)}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <p className="font-semibold tabular-nums">{formatARS(product.priceMinor)}</p>
                                <label className="flex items-center gap-2 text-sm">
                                    <Switch
                                        checked={product.isPublished}
                                        disabled={save.isPending}
                                        onCheckedChange={(isPublished) =>
                                            void run(() => save.mutateAsync({ id: product.id, isPublished }))
                                        }
                                    />
                                    {product.isPublished ? 'Publicado' : 'Oculto'}
                                </label>
                                <label className="flex items-center gap-2 text-sm">
                                    <Switch
                                        checked={product.isAvailable}
                                        disabled={save.isPending}
                                        onCheckedChange={(isAvailable) =>
                                            void run(() => save.mutateAsync({ id: product.id, isAvailable }))
                                        }
                                    />
                                    {product.isAvailable ? 'Disponible' : 'No disponible'}
                                </label>
                                <Button variant="outline" size="sm" onClick={() => setEditing(product)}>
                                    Editar
                                </Button>
                                <Button variant="destructive" size="sm" onClick={() => setArchiving(product)}>
                                    Archivar
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : null}

            {totalPages > 1 || page > 1 ? (
                <div className="flex items-center justify-end gap-3 text-sm">
                    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                        Anterior
                    </Button>
                    <span>
                        Página {page} de {totalPages}
                    </span>
                    <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                        Siguiente
                    </Button>
                </div>
            ) : null}

            {editing !== undefined ? (
                <ProductFormDialog product={editing} categories={categories} onClose={() => setEditing(undefined)} />
            ) : null}

            <ConfirmDialog
                open={archiving !== null}
                onOpenChange={(open) => {
                    if (!open) setArchiving(null);
                }}
                title="Archivar producto"
                description={`«${archiving?.name ?? ''}» deja de aparecer en la carta.`}
                confirmLabel="Archivar"
                destructive
                loading={archive.isPending}
                onConfirm={() => {
                    if (!archiving) return;
                    void run(() => archive.mutateAsync(archiving.id)).then(() => setArchiving(null));
                }}
            />
        </section>
    );
}
