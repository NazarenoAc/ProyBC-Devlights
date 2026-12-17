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

import { CategoryFormDialog } from './category-form-dialog';
import { useArchiveCategory, useCategories, useSaveCategory, type Category } from './use-categories';

function errorText(error: unknown): string {
    return error instanceof ApiError ? error.message : 'No pudimos completar la acción. Probá de nuevo.';
}

export function CategoriesSection() {
    const categories = useCategories();
    const save = useSaveCategory();
    const archive = useArchiveCategory();

    // undefined: cerrado. null: alta. Una categoría: edición.
    const [editing, setEditing] = useState<Category | null | undefined>(undefined);
    const [archiving, setArchiving] = useState<Category | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const items = categories.data?.items ?? [];
    const nextOrder = Math.min(9999, Math.max(0, ...items.map((item) => item.sortOrder)) + 1);

    async function run(action: () => Promise<unknown>) {
        setActionError(null);
        try {
            await action();
        } catch (error) {
            setActionError(errorText(error));
        }
    }

    return (
        <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">Categorías</h3>
                <Button onClick={() => setEditing(null)}>
                    <Plus aria-hidden="true" />
                    Nueva categoría
                </Button>
            </div>

            {actionError ? (
                <p role="alert" className="rounded-lg bg-status-call/10 p-3 text-sm text-status-call">
                    {actionError}
                </p>
            ) : null}
            {categories.isPending ? <LoadingSkeleton /> : null}
            {categories.isError ? <ErrorMessage onRetry={() => void categories.refetch()} /> : null}
            {categories.data && items.length === 0 ? <EmptyState title="Todavía no hay categorías" /> : null}

            {items.length > 0 ? (
                <ul className="divide-y rounded-xl border bg-white">
                    {items.map((category) => (
                        <li key={category.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                            <p className="font-medium">
                                <span className="mr-3 tabular-nums text-muted-foreground">{category.sortOrder}</span>
                                {category.name}
                            </p>
                            <div className="flex items-center gap-3">
                                <label className="flex items-center gap-2 text-sm">
                                    <Switch
                                        checked={category.isPublished}
                                        disabled={save.isPending}
                                        onCheckedChange={(isPublished) =>
                                            void run(() => save.mutateAsync({ id: category.id, isPublished }))
                                        }
                                    />
                                    {category.isPublished ? 'Publicada' : 'Oculta'}
                                </label>
                                <Button variant="outline" size="sm" onClick={() => setEditing(category)}>
                                    Editar
                                </Button>
                                <Button variant="destructive" size="sm" onClick={() => setArchiving(category)}>
                                    Archivar
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : null}

            {editing !== undefined ? (
                <CategoryFormDialog category={editing} nextOrder={nextOrder} onClose={() => setEditing(undefined)} />
            ) : null}

            <ConfirmDialog
                open={archiving !== null}
                onOpenChange={(open) => {
                    if (!open) setArchiving(null);
                }}
                title="Archivar categoría"
                description={`«${archiving?.name ?? ''}» deja de aparecer en la carta.`}
                confirmLabel="Archivar"
                destructive
                loading={archive.isPending}
                onConfirm={() => {
                    if (!archiving) return;
                    // Si tiene productos, el servidor responde 409 y se muestra el motivo.
                    void run(() => archive.mutateAsync(archiving.id)).then(() => setArchiving(null));
                }}
            />
        </section>
    );
}
