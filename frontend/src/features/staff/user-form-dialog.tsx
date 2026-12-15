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
import { useCreateUser, useUpdateUser } from '@/features/staff/use-staff';
import { ApiError } from '@/lib/api-client';
import { ROLE_LABELS, type UserDto } from '@/types/api';

type FormValues = { name: string; email: string; password: string; role: 'ADMIN' | 'CASHIER' };

function makeSchema(editing: boolean) {
    return z.object({
        name: z.string().trim().min(1, 'Ingresá el nombre').max(80, 'Máximo 80 caracteres'),
        email: editing ? z.string() : z.email('Ingresá un email válido').max(254),
        password: editing
            ? z
                  .string()
                  .max(200)
                  .refine((value) => value === '' || value.length >= 8, 'Mínimo 8 caracteres')
            : z.string().min(8, 'Mínimo 8 caracteres').max(200),
        role: z.enum(['ADMIN', 'CASHIER']),
    });
}

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    // Sin usuario: alta. Con usuario: edición.
    user?: UserDto | null;
};

export function UserFormDialog({ open, onOpenChange, user }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                {/* El formulario se monta de nuevo cada vez que se abre, así no arrastra datos viejos. */}
                {open ? <UserForm user={user ?? null} onDone={() => onOpenChange(false)} /> : null}
            </DialogContent>
        </Dialog>
    );
}

function UserForm({ user, onDone }: { user: UserDto | null; onDone: () => void }) {
    const editing = user !== null;
    const [serverError, setServerError] = useState<string | null>(null);
    const createUser = useCreateUser();
    const updateUser = useUpdateUser();

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        resolver: zodResolver(makeSchema(editing)),
        defaultValues: {
            name: user?.name ?? '',
            email: user?.email ?? '',
            password: '',
            role: user?.role ?? 'CASHIER',
        },
    });

    async function onSubmit(values: FormValues) {
        setServerError(null);
        try {
            if (user) {
                await updateUser.mutateAsync({
                    id: user.id,
                    name: values.name,
                    role: values.role,
                    ...(values.password ? { password: values.password } : {}),
                });
            } else {
                await createUser.mutateAsync(values);
            }
            onDone();
        } catch (error) {
            if (error instanceof ApiError) {
                for (const [field, message] of Object.entries(error.fields ?? {})) {
                    if (field === 'name' || field === 'email' || field === 'password' || field === 'role') {
                        setError(field, { message });
                    }
                }
                setServerError(error.message);
            } else {
                setServerError('No pudimos conectarnos con el servidor. Probá de nuevo en un momento.');
            }
        }
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle>{editing ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
                <DialogDescription>
                    {editing
                        ? 'Dejá la contraseña vacía si no querés cambiarla.'
                        : 'El usuario va a entrar con este email y contraseña.'}
                </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="user-name">Nombre</Label>
                    <Input id="user-name" aria-invalid={errors.name ? true : undefined} {...register('name')} />
                    {errors.name ? <p className="text-sm text-status-call">{errors.name.message}</p> : null}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="user-email">Email</Label>
                    <Input
                        id="user-email"
                        type="email"
                        autoComplete="off"
                        readOnly={editing}
                        aria-invalid={errors.email ? true : undefined}
                        {...register('email')}
                    />
                    {errors.email ? <p className="text-sm text-status-call">{errors.email.message}</p> : null}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="user-password">{editing ? 'Contraseña nueva (opcional)' : 'Contraseña'}</Label>
                    <Input
                        id="user-password"
                        type="password"
                        autoComplete="new-password"
                        aria-invalid={errors.password ? true : undefined}
                        {...register('password')}
                    />
                    {errors.password ? <p className="text-sm text-status-call">{errors.password.message}</p> : null}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="user-role">Rol</Label>
                    <select
                        id="user-role"
                        className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                        {...register('role')}>
                        <option value="CASHIER">{ROLE_LABELS.CASHIER}</option>
                        <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
                    </select>
                    {errors.role ? <p className="text-sm text-status-call">{errors.role.message}</p> : null}
                </div>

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
