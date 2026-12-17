'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { Product } from '@/features/menu/use-products';
import { ApiError, api } from '@/lib/api-client';
import { formatARS } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types/api';

type Line = {
    id: string;
    name: string;
    quantity: number;
    subtotalMinor: number;
    note: string | null;
    status: 'ACTIVE' | 'VOIDED';
    voidReason: string | null;
};

// No usa crypto.randomUUID: no existe al entrar por http con la IP de la red.
const newKey = () => `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

const errorText = (error: unknown) =>
    error instanceof ApiError ? error.message : 'No pudimos completar la acción. Probá de nuevo.';

async function fetchAllProducts() {
    const items: Product[] = [];
    for (let page = 1; ; page++) {
        const data = await api.get<Paginated<Product>>(`/products?page=${page}&limit=100`);
        items.push(...data.items);
        if (items.length >= data.total || data.items.length === 0) return items;
    }
}

// Sección del panel de mesa en caja. Recibe la sesión activa de la mesa.
export function TableConsumptions({ sessionId }: { sessionId: string }) {
    const queryClient = useQueryClient();
    const path = `/table-sessions/${sessionId}/consumptions`;
    const key = ['table-sessions', sessionId, 'consumptions'];

    const lines = useQuery({
        queryKey: key,
        queryFn: () => api.get<{ items: Line[] }>(path),
        refetchInterval: 30_000,
    });
    const products = useQuery({ queryKey: ['products', 'all'], queryFn: fetchAllProducts });

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<Product | null>(null);
    const [quantity, setQuantity] = useState(1);
    const [note, setNote] = useState('');
    // La misma clave mientras no cambie el formulario, así un reintento no duplica.
    const [idempotencyKey, setIdempotencyKey] = useState(newKey);
    const [change, setChange] = useState<{ line: Line; type: 'void' | 'correct' } | null>(null);
    const [reason, setReason] = useState('');
    const [newQuantity, setNewQuantity] = useState(1);

    const refresh = () => queryClient.invalidateQueries({ queryKey: key });

    const add = useMutation({
        mutationFn: (productId: string) =>
            api.post(path, { productId, quantity, note }, { headers: { 'Idempotency-Key': idempotencyKey } }),
        onSuccess: () => {
            setSelected(null);
            setSearch('');
            setQuantity(1);
            setNote('');
            setIdempotencyKey(newKey());
        },
        onSettled: refresh,
    });

    const edit = useMutation({
        mutationFn: ({ line, type }: { line: Line; type: 'void' | 'correct' }) =>
            api.post(`${path}/${line.id}/${type}`, {
                reason,
                ...(type === 'correct' ? { quantity: newQuantity } : {}),
            }),
        onSuccess: () => setChange(null),
        onSettled: refresh,
    });

    const items = lines.data?.items ?? [];
    const total = items.reduce((sum, line) => (line.status === 'ACTIVE' ? sum + line.subtotalMinor : sum), 0);
    const term = search.trim().toLowerCase();
    const matches = term ? (products.data ?? []).filter((p) => p.name.toLowerCase().includes(term)).slice(0, 8) : [];

    function submit(event: FormEvent) {
        event.preventDefault();
        if (selected && quantity >= 1 && !add.isPending) add.mutate(selected.id);
    }

    function openChange(line: Line, type: 'void' | 'correct') {
        edit.reset();
        setReason('');
        setNewQuantity(line.quantity);
        setChange({ line, type });
    }

    return (
        <section className="space-y-3">
            <h3 className="font-semibold">Consumos</h3>

            <form onSubmit={submit} className="space-y-2">
                <Input
                    aria-label="Buscar producto"
                    placeholder="Buscar producto"
                    value={selected ? selected.name : search}
                    onChange={(event) => {
                        setSelected(null);
                        setSearch(event.target.value);
                        setIdempotencyKey(newKey());
                    }}
                />
                {!selected && matches.length > 0 ? (
                    <ul className="rounded-lg border">
                        {matches.map((product) => (
                            <li key={product.id}>
                                <button
                                    type="button"
                                    className="flex w-full justify-between gap-2 p-2 text-left text-sm hover:bg-muted"
                                    onClick={() => setSelected(product)}>
                                    <span>{product.name}</span>
                                    <span>{formatARS(product.priceMinor)}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : null}
                <div className="flex gap-2">
                    <Input
                        aria-label="Cantidad"
                        type="number"
                        min={1}
                        max={999}
                        className="w-20"
                        value={quantity}
                        onChange={(event) => {
                            setQuantity(Number(event.target.value));
                            setIdempotencyKey(newKey());
                        }}
                    />
                    <Input
                        aria-label="Nota"
                        placeholder="Nota (opcional)"
                        maxLength={200}
                        value={note}
                        onChange={(event) => {
                            setNote(event.target.value);
                            setIdempotencyKey(newKey());
                        }}
                    />
                    <Button type="submit" disabled={!selected || quantity < 1 || add.isPending}>
                        Agregar
                    </Button>
                </div>
                {add.isError ? <p className="text-sm text-status-call">{errorText(add.error)}</p> : null}
                {products.isError ? <p className="text-sm text-status-call">No se pudo cargar la carta.</p> : null}
            </form>

            {lines.isPending ? <p className="text-sm">Cargando…</p> : null}
            {lines.isError ? <p className="text-sm text-status-call">{errorText(lines.error)}</p> : null}
            {lines.data && items.length === 0 ? <p className="text-sm">Sin consumos registrados</p> : null}

            <ul className="divide-y">
                {items.map((line) => (
                    <li key={line.id} className="space-y-1 py-2 text-sm">
                        <div className={cn('flex justify-between gap-2', line.status === 'VOIDED' && 'line-through')}>
                            <span>
                                {line.quantity} × {line.name}
                            </span>
                            <span className="tabular-nums">{formatARS(line.subtotalMinor)}</span>
                        </div>
                        {line.note ? <p className="text-muted-foreground">{line.note}</p> : null}
                        {line.status === 'VOIDED' ? (
                            <p className="text-muted-foreground">Anulado: {line.voidReason}</p>
                        ) : (
                            <div className="flex gap-2">
                                <Button variant="outline" size="xs" onClick={() => openChange(line, 'correct')}>
                                    Corregir
                                </Button>
                                <Button variant="destructive" size="xs" onClick={() => openChange(line, 'void')}>
                                    Anular
                                </Button>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
            <p className="flex justify-between font-bold">
                <span>Total</span>
                <span className="tabular-nums">{formatARS(total)}</span>
            </p>

            <Dialog open={change !== null} onOpenChange={(open) => !open && setChange(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {change?.type === 'correct' ? 'Corregir' : 'Anular'} {change?.line.name}
                        </DialogTitle>
                    </DialogHeader>
                    <form
                        className="space-y-3"
                        onSubmit={(event) => {
                            event.preventDefault();
                            if (change && reason.trim()) edit.mutate(change);
                        }}>
                        {change?.type === 'correct' ? (
                            <Input
                                aria-label="Cantidad correcta"
                                type="number"
                                min={1}
                                max={999}
                                value={newQuantity}
                                onChange={(event) => setNewQuantity(Number(event.target.value))}
                            />
                        ) : null}
                        <Input
                            aria-label="Motivo"
                            placeholder="Motivo (obligatorio)"
                            maxLength={200}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                        />
                        {edit.isError ? <p className="text-sm text-status-call">{errorText(edit.error)}</p> : null}
                        <Button type="submit" disabled={!reason.trim() || edit.isPending}>
                            Confirmar
                        </Button>
                    </form>
                </DialogContent>
            </Dialog>
        </section>
    );
}
