'use client';

import { LayoutGrid, List, Plus, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TableCard } from '@/features/tables/table-card';
import { TableDetailSheet } from '@/features/tables/table-detail-sheet';
import { TableFormDialog } from '@/features/tables/table-form-dialog';
import { TableList } from '@/features/tables/table-list';
import { TABLE_STATUS_META, TABLE_STATUS_OPTIONS } from '@/features/tables/table-meta';
import { QrDialog } from '@/features/tables/qr-dialog';
import { TABLES_PAGE_SIZE, useTables, useTableSectors } from '@/features/tables/use-tables';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';
import type { TableDto, TableStatus } from '@/types/api';

type ViewMode = 'cards' | 'list';

const LEGEND_ORDER: TableStatus[] = ['AVAILABLE', 'OCCUPIED', 'INACTIVE'];

const SELECT_CLASS =
    'h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50';

export default function TablesPage() {
    const [view, setView] = useState<ViewMode>('cards');
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [sector, setSector] = useState('');
    const [status, setStatus] = useState<TableStatus | ''>('');

    const [detailId, setDetailId] = useState<string | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<TableDto | null>(null);
    const [qrId, setQrId] = useState<string | null>(null);

    const now = useNow(1000);

    // The search waits for a pause in typing so the server is not asked on every keystroke.
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        setPage(1);
    }, [sector, status]);

    const tables = useTables({ page, search, sector, status });
    const sectors = useTableSectors();

    const hasFilters = search !== '' || sector !== '' || status !== '';

    function clearFilters() {
        setSearchInput('');
        setSearch('');
        setSector('');
        setStatus('');
        setPage(1);
    }

    function openCreate() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(table: TableDto) {
        setDetailId(null);
        setEditing(table);
        setFormOpen(true);
    }

    function openQr(table: TableDto) {
        setDetailId(null);
        setQrId(table.id);
    }

    const items = tables.data?.items ?? [];
    const total = tables.data?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / TABLES_PAGE_SIZE));
    const from = total === 0 ? 0 : (page - 1) * TABLES_PAGE_SIZE + 1;
    const to = Math.min(page * TABLES_PAGE_SIZE, total);
    const sectorOptions = Array.from(new Set([...(sectors.data ?? []), ...items.map((t) => t.sector).filter((s): s is string => !!s)])).sort((a, b) => a.localeCompare(b, 'es'));

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-2xl font-bold">Mesas</h2>
                    {tables.data ? (
                        <p className="text-sm text-muted-foreground">
                            {total} {total === 1 ? 'mesa' : 'mesas'}
                            {hasFilters ? ' con los filtros aplicados' : ''}
                        </p>
                    ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div
                        role="group"
                        aria-label="Vista de mesas"
                        className="flex items-center gap-1 rounded-lg border bg-white p-1">
                        <Button
                            variant={view === 'cards' ? 'secondary' : 'ghost'}
                            size="sm"
                            aria-pressed={view === 'cards'}
                            onClick={() => setView('cards')}>
                            <LayoutGrid aria-hidden="true" />
                            Tarjetas
                        </Button>
                        <Button
                            variant={view === 'list' ? 'secondary' : 'ghost'}
                            size="sm"
                            aria-pressed={view === 'list'}
                            onClick={() => setView('list')}>
                            <List aria-hidden="true" />
                            Lista
                        </Button>
                    </div>
                    <Button onClick={openCreate}>
                        <Plus aria-hidden="true" />
                        Nueva mesa
                    </Button>
                </div>
            </div>

            <section aria-label="Filtros de mesas" className="rounded-xl border bg-white p-4 shadow-sm">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="tables-search">Buscar</Label>
                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                id="tables-search"
                                value={searchInput}
                                onChange={(event) => setSearchInput(event.target.value)}
                                placeholder="Número o nombre"
                                maxLength={80}
                                className="pl-8"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="tables-sector">Sector</Label>
                        <select
                            id="tables-sector"
                            value={sector}
                            onChange={(event) => setSector(event.target.value)}
                            className={SELECT_CLASS}>
                            <option value="">Todos los sectores</option>
                            {sectorOptions.map((option) => (
                                <option key={option} value={option}>
                                    {option}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="tables-status">Estado</Label>
                        <select
                            id="tables-status"
                            value={status}
                            onChange={(event) => setStatus(event.target.value as TableStatus | '')}
                            className={SELECT_CLASS}>
                            {TABLE_STATUS_OPTIONS.map((option) => (
                                <option key={option.value || 'all'} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-end">
                        <Button variant="outline" onClick={clearFilters} disabled={!hasFilters && searchInput === ''}>
                            <X aria-hidden="true" />
                            Limpiar filtros
                        </Button>
                    </div>
                </div>
            </section>

            <div className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Leyenda de estados">
                {LEGEND_ORDER.map((item) => {
                    const meta = TABLE_STATUS_META[item];
                    return (
                        <span key={item} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                            <span
                                className={cn('flex size-5 items-center justify-center rounded-full', meta.iconBox)}
                                aria-hidden="true">
                                <meta.icon className="size-3.5" />
                            </span>
                            {meta.label}
                        </span>
                    );
                })}
            </div>

            {tables.isPending ? <LoadingSkeleton rows={4} /> : null}
            {tables.isError ? (
                <ErrorMessage
                    message="No pudimos cargar las mesas."
                    onRetry={() => void tables.refetch()}
                />
            ) : null}

            {tables.data && total === 0 && !hasFilters && searchInput === '' ? (
                <EmptyState
                    icon={LayoutGrid}
                    title="Todavía no hay mesas"
                    description="Cargá la primera mesa para generar su QR y empezar a operar el salón."
                    action={
                        <Button onClick={openCreate}>
                            <Plus aria-hidden="true" />
                            Nueva mesa
                        </Button>
                    }
                />
            ) : null}

            {tables.data && total === 0 && hasFilters ? (
                <EmptyState
                    icon={Search}
                    title="No encontramos mesas con esos filtros"
                    description="Probá con otro número, nombre, sector o estado."
                    action={
                        <Button variant="outline" onClick={clearFilters}>
                            Limpiar filtros
                        </Button>
                    }
                />
            ) : null}

            {items.length > 0 && view === 'cards' ? (
                <section
                    aria-label="Mesas del salón"
                    className={cn(
                        'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
                        tables.isFetching && 'opacity-70 transition-opacity',
                    )}>
                    {items.map((table) => (
                        <TableCard
                            key={table.id}
                            table={table}
                            now={now}
                            onOpen={(item) => setDetailId(item.id)}
                            onEdit={openEdit}
                            onQr={openQr}
                        />
                    ))}
                </section>
            ) : null}

            {items.length > 0 && view === 'list' ? (
                <div className={cn(tables.isFetching && 'opacity-70 transition-opacity')}>
                    <TableList
                        tables={items}
                        now={now}
                        onOpen={(item) => setDetailId(item.id)}
                        onEdit={openEdit}
                        onQr={openQr}
                    />
                </div>
            ) : null}

            {tables.data && total > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <p className="text-muted-foreground">
                        Mostrando {from}–{to} de {total}
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page <= 1}
                            onClick={() => setPage((value) => Math.max(1, value - 1))}>
                            Anterior
                        </Button>
                        <span className="text-muted-foreground">
                            Página {page} de {totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page >= totalPages}
                            onClick={() => setPage((value) => value + 1)}>
                            Siguiente
                        </Button>
                    </div>
                </div>
            ) : null}

            <TableDetailSheet
                open={detailId !== null}
                tableId={detailId}
                onOpenChange={(open) => {
                    if (!open) setDetailId(null);
                }}
                onEdit={openEdit}
                onQr={openQr}
                onArchived={() => setDetailId(null)}
            />

            <TableFormDialog open={formOpen} onOpenChange={setFormOpen} table={editing} />

            <QrDialog
                open={qrId !== null}
                onOpenChange={(open) => {
                    if (!open) setQrId(null);
                }}
                tableId={qrId}
            />
        </div>
    );
}
