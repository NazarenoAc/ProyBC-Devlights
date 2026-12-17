'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api-client';
import type { TableDto } from '@/types/api';

import { useCreateTable, useUpdateTable, type CreateTableValues } from './use-tables';

const tableFormSchema = z.object({
    number: z
        .number({ error: 'Ingresá un número válido' })
        .int('Tiene que ser un número entero positivo')
        .min(1, 'Tiene que ser un número entero positivo')
        .max(9999, 'El número no puede ser mayor que 9999'),
    capacity: z
        .number({ error: 'Ingresá una capacidad válida' })
        .int('La capacidad tiene que ser un número entero positivo')
        .min(1, 'La capacidad tiene que ser un número entero positivo')
        .max(50, 'La capacidad no puede ser mayor que 50'),
    name: z.string().trim().max(80, 'El nombre no puede superar los 80 caracteres'),
    sector: z.string().trim().max(60, 'El sector no puede superar los 60 caracteres'),
    isActive: z.boolean(),
});

type FormValues = z.infer<typeof tableFormSchema>;

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    // Sin mesa: alta. Con mesa: edición.
    table?: TableDto | null;
};

export function TableFormDialog({ open, onOpenChange, table }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                {/* El formulario se monta de nuevo cada vez que se abre, así no arrastra datos viejos. */}
                {open ? <TableForm table={table ?? null} onDone={() => onOpenChange(false)} /> : null}
            </DialogContent>
        </Dialog>
    );
}

function TableForm({ table, onDone }: { table: TableDto | null; onDone: () => void }) {
    const editing = table !== null;
    const [serverError, setServerError] = useState<string | null>(null);
    const createTable = useCreateTable();
    const updateTable = useUpdateTable();

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        resolver: zodResolver(tableFormSchema),
        defaultValues: {
            number: table?.number,
            capacity: table?.capacity ?? 4,
            name: table?.name ?? '',
            sector: table?.sector ?? '',
            isActive: table?.isActive ?? true,
        },
    });

    async function onSubmit(values: FormValues) {
        setServerError(null);
        const payload: CreateTableValues = {
            number: values.number,
            capacity: values.capacity,
            name: values.name.trim(),
            sector: values.sector.trim(),
        };
        try {
            if (table) {
                await updateTable.mutateAsync({ id: table.id, ...payload, isActive: values.isActive });
            } else {
                await createTable.mutateAsync(payload);
            }
            onDone();
        } catch (error) {
            if (error instanceof ApiError) {
                let fieldError = false;
                for (const [field, message] of Object.entries(error.fields ?? {})) {
                    if (
                        field === 'number' ||
                        field === 'capacity' ||
                        field === 'name' ||
                        field === 'sector' ||
                        field === 'isActive'
                    ) {
                        setError(field, { message });
                        fieldError = true;
                    }
                }
                if (error.status === 409 && error.message.includes('número')) {
                    setError('number', { message: error.message });
                    fieldError = true;
                }
                // Field errors are shown under each input; the banner is for rules of the server.
                if (!fieldError) setServerError(error.message);
            } else {
                setServerError('No pudimos conectarnos con el servidor. Probá de nuevo en un momento.');
            }
        }
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle>{editing ? `Editar mesa ${table.number}` : 'Nueva mesa'}</DialogTitle>
                <DialogDescription>
                    {editing
                        ? 'Cambiá los datos de la mesa o su habilitación para operar.'
                        : 'Cargá los datos de la mesa. El QR se genera automáticamente.'}
                </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="table-number">Número</Label>
                        <Input
                            id="table-number"
                            type="number"
                            min={1}
                            max={9999}
                            inputMode="numeric"
                            aria-invalid={errors.number ? true : undefined}
                            {...register('number', { valueAsNumber: true })}
                        />
                        {errors.number ? <p className="text-sm text-status-call">{errors.number.message}</p> : null}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="table-capacity">Capacidad</Label>
                        <Input
                            id="table-capacity"
                            type="number"
                            min={1}
                            max={50}
                            inputMode="numeric"
                            aria-invalid={errors.capacity ? true : undefined}
                            {...register('capacity', { valueAsNumber: true })}
                        />
                        {errors.capacity ? <p className="text-sm text-status-call">{errors.capacity.message}</p> : null}
                    </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="table-name">Nombre (opcional)</Label>
                    <Input
                        id="table-name"
                        maxLength={80}
                        aria-invalid={errors.name ? true : undefined}
                        {...register('name')}
                    />
                    {errors.name ? <p className="text-sm text-status-call">{errors.name.message}</p> : null}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="table-sector">Sector (opcional)</Label>
                    <Input
                        id="table-sector"
                        maxLength={60}
                        placeholder="Por ejemplo: Salón, Terraza"
                        aria-invalid={errors.sector ? true : undefined}
                        {...register('sector')}
                    />
                    {errors.sector ? <p className="text-sm text-status-call">{errors.sector.message}</p> : null}
                </div>

                {editing ? (
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" className="size-4 accent-brand-600" {...register('isActive')} />
                            Mesa habilitada para operar
                        </label>
                        {errors.isActive ? <p className="text-sm text-status-call">{errors.isActive.message}</p> : null}
                        <p className="text-xs text-muted-foreground">
                            Una mesa ocupada no se puede desactivar hasta liberarla.
                        </p>
                    </div>
                ) : null}

                {serverError ? (
                    <p role="alert" className="rounded-md bg-status-call/10 p-3 text-sm text-status-call">
                        {serverError}
                    </p>
                ) : null}

                <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={onDone} disabled={isSubmitting}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <>
                                <Loader2 className="animate-spin" aria-hidden="true" />
                                Guardando…
                            </>
                        ) : (
                            'Guardar'
                        )}
                    </Button>
                </div>
            </form>
        </>
    );
}
