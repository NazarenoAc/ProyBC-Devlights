'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api-client';

import { useSaveCategory, type Category } from './use-categories';

const schema = z.object({
    name: z
        .string()
        .trim()
        .min(1, 'Ingresá el nombre')
        .max(60, 'Máximo 60 caracteres')
        .refine((value) => !/[<>]/.test(value), 'No puede tener los símbolos < ni >'),
    sortOrder: z
        .number('Ingresá un número')
        .int('Tiene que ser un número entero')
        .min(0, 'No puede ser negativo')
        .max(9999, 'Máximo 9999'),
});

type FormValues = z.infer<typeof schema>;

type Props = { category: Category | null; nextOrder: number; onClose: () => void };

// Se monta solo mientras está abierto, así no arrastra datos viejos.
export function CategoryFormDialog({ category, nextOrder, onClose }: Props) {
    const save = useSaveCategory();
    const [serverError, setServerError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: { name: category?.name ?? '', sortOrder: category?.sortOrder ?? nextOrder },
    });

    async function onSubmit(values: FormValues) {
        setServerError(null);
        try {
            await save.mutateAsync({ ...values, ...(category ? { id: category.id } : {}) });
            onClose();
        } catch (error) {
            setServerError(error instanceof ApiError ? error.message : 'No pudimos guardar. Probá de nuevo.');
        }
    }

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{category ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="category-name">Nombre</Label>
                        <Input id="category-name" {...register('name')} />
                        {errors.name ? <p className="text-sm text-status-call">{errors.name.message}</p> : null}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="category-order">Orden (el menor aparece primero)</Label>
                        <Input id="category-order" type="number" {...register('sortOrder', { valueAsNumber: true })} />
                        {errors.sortOrder ? <p className="text-sm text-status-call">{errors.sortOrder.message}</p> : null}
                    </div>
                    {serverError ? (
                        <p role="alert" className="text-sm text-status-call">
                            {serverError}
                        </p>
                    ) : null}
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={save.isPending}>
                            {save.isPending ? 'Guardando…' : 'Guardar'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
