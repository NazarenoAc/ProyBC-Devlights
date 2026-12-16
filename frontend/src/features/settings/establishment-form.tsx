'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUpdateEstablishment } from '@/features/settings/use-update-establishment';
import { ApiError } from '@/lib/api-client';
import type { EstablishmentDto } from '@/types/api';

function isHttpsUrl(value: string) {
    try {
        return new URL(value).protocol === 'https:';
    } catch {
        return false;
    }
}

function isValidTimezone(value: string) {
    try {
        new Intl.DateTimeFormat('es-AR', { timeZone: value });
        return true;
    } catch {
        return false;
    }
}

const schema = z.object({
    name: z.string().trim().min(1, 'Ingresá el nombre del local').max(80, 'Máximo 80 caracteres'),
    timezone: z
        .string()
        .trim()
        .refine(isValidTimezone, 'Zona horaria inválida, por ejemplo America/Argentina/Buenos_Aires'),
    logoUrl: z
        .string()
        .trim()
        .max(500, 'Máximo 500 caracteres')
        .refine((value) => value === '' || isHttpsUrl(value), 'Tiene que ser una dirección https://'),
    brandColor: z
        .string()
        .trim()
        .refine((value) => value === '' || /^#[0-9a-fA-F]{6}$/.test(value), 'Usá el formato #RRGGBB'),
});

type FormValues = z.infer<typeof schema>;
const FIELDS = ['name', 'timezone', 'logoUrl', 'brandColor'] as const;

export function EstablishmentForm({ establishment }: { establishment: EstablishmentDto }) {
    const [serverError, setServerError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);
    const update = useUpdateEstablishment();

    const {
        register,
        handleSubmit,
        setError,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: establishment.name,
            timezone: establishment.timezone,
            logoUrl: establishment.logoUrl ?? '',
            brandColor: establishment.brandColor ?? '',
        },
    });

    async function onSubmit(values: FormValues) {
        setServerError(null);
        setSaved(false);
        try {
            const result = await update.mutateAsync({
                name: values.name,
                timezone: values.timezone,
                logoUrl: values.logoUrl === '' ? null : values.logoUrl,
                brandColor: values.brandColor === '' ? null : values.brandColor,
            });
            reset({
                name: result.name,
                timezone: result.timezone,
                logoUrl: result.logoUrl ?? '',
                brandColor: result.brandColor ?? '',
            });
            setSaved(true);
        } catch (error) {
            if (error instanceof ApiError) {
                for (const [field, message] of Object.entries(error.fields ?? {})) {
                    if ((FIELDS as readonly string[]).includes(field)) {
                        setError(field as (typeof FIELDS)[number], { message });
                    }
                }
                setServerError(error.message);
            } else {
                setServerError('No pudimos conectarnos con el servidor. Probá de nuevo en un momento.');
            }
        }
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="max-w-xl space-y-4 rounded-xl border bg-white p-6 shadow-sm">
            <div className="space-y-2">
                <Label htmlFor="est-name">Nombre del local</Label>
                <Input id="est-name" aria-invalid={errors.name ? true : undefined} {...register('name')} />
                {errors.name ? <p className="text-sm text-status-call">{errors.name.message}</p> : null}
            </div>

            <div className="space-y-2">
                <Label htmlFor="est-timezone">Zona horaria</Label>
                <Input id="est-timezone" aria-invalid={errors.timezone ? true : undefined} {...register('timezone')} />
                {errors.timezone ? <p className="text-sm text-status-call">{errors.timezone.message}</p> : null}
            </div>

            <div className="space-y-2">
                <Label htmlFor="est-logo">Logo (dirección https://, opcional)</Label>
                <Input
                    id="est-logo"
                    type="url"
                    aria-invalid={errors.logoUrl ? true : undefined}
                    {...register('logoUrl')}
                />
                {errors.logoUrl ? <p className="text-sm text-status-call">{errors.logoUrl.message}</p> : null}
            </div>

            <div className="space-y-2">
                <Label htmlFor="est-color">Color de la marca (#RRGGBB, opcional)</Label>
                <Input
                    id="est-color"
                    placeholder="#7c3aed"
                    aria-invalid={errors.brandColor ? true : undefined}
                    {...register('brandColor')}
                />
                {errors.brandColor ? <p className="text-sm text-status-call">{errors.brandColor.message}</p> : null}
            </div>

            {serverError ? (
                <p role="alert" className="rounded-md bg-status-call/10 p-3 text-sm text-status-call">
                    {serverError}
                </p>
            ) : null}
            {saved ? (
                <p role="status" className="rounded-md bg-status-available/10 p-3 text-sm text-status-available">
                    Cambios guardados.
                </p>
            ) : null}

            <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                    <>
                        <Loader2 className="animate-spin" aria-hidden="true" />
                        Guardando…
                    </>
                ) : (
                    'Guardar cambios'
                )}
            </Button>
        </form>
    );
}
