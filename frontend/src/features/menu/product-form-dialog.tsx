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

import { minorToPriceInput, parsePriceToMinor } from './price';
import type { Category } from './use-categories';
import { useSaveProduct, type Product } from './use-products';

const plain = (value: string) => !/[<>]/.test(value);
const noSymbols = 'No puede tener los símbolos < ni >';

const schema = z.object({
    categoryId: z.string().min(1, 'Elegí una categoría'),
    name: z.string().trim().min(1, 'Ingresá el nombre').max(80, 'Máximo 80 caracteres').refine(plain, noSymbols),
    description: z.string().trim().max(300, 'Máximo 300 caracteres').refine(plain, noSymbols),
    price: z.string().refine((value) => {
        const minor = parsePriceToMinor(value);
        return minor !== null && minor <= 1_000_000_000;
    }, 'Ingresá un precio válido, por ejemplo 13.500,00'),
    imageUrl: z.string().trim().max(500, 'Máximo 500 caracteres'),
});

type FormValues = z.infer<typeof schema>;

const TEXT_FIELDS = [
    { name: 'name', label: 'Nombre' },
    { name: 'description', label: 'Descripción (opcional)' },
    { name: 'price', label: 'Precio en pesos' },
    { name: 'imageUrl', label: 'Foto (dirección https://, opcional)' },
] as const;

type Props = { product: Product | null; categories: Category[]; onClose: () => void };

export function ProductFormDialog({ product, categories, onClose }: Props) {
    const save = useSaveProduct();
    const [serverError, setServerError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            categoryId: product?.categoryId ?? categories[0]?.id ?? '',
            name: product?.name ?? '',
            description: product?.description ?? '',
            price: product ? minorToPriceInput(product.priceMinor) : '',
            imageUrl: product?.imageUrl ?? '',
        },
    });

    async function onSubmit({ price, ...values }: FormValues) {
        const priceMinor = parsePriceToMinor(price);
        if (priceMinor === null) return;
        setServerError(null);
        try {
            await save.mutateAsync({ ...values, priceMinor, ...(product ? { id: product.id } : {}) });
            onClose();
        } catch (error) {
            if (error instanceof ApiError) {
                // El servidor explica qué campo está mal, por ejemplo un dominio de foto no permitido.
                setServerError(Object.values(error.fields ?? {}).join(' ') || error.message);
            } else {
                setServerError('No pudimos guardar. Probá de nuevo.');
            }
        }
    }

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{product ? 'Editar producto' : 'Nuevo producto'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="product-category">Categoría</Label>
                        <select
                            id="product-category"
                            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                            {...register('categoryId')}>
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                        {errors.categoryId ? (
                            <p className="text-sm text-status-call">{errors.categoryId.message}</p>
                        ) : null}
                    </div>

                    {TEXT_FIELDS.map((field) => (
                        <div key={field.name} className="space-y-2">
                            <Label htmlFor={`product-${field.name}`}>{field.label}</Label>
                            <Input id={`product-${field.name}`} {...register(field.name)} />
                            {errors[field.name] ? (
                                <p className="text-sm text-status-call">{errors[field.name]?.message}</p>
                            ) : null}
                        </div>
                    ))}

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
