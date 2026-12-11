'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, api } from '@/lib/api-client';

const loginSchema = z.object({
    email: z.string().trim().min(1, 'Ingresá tu email'),
    password: z.string().min(1, 'Ingresá tu contraseña'),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
    const router = useRouter();
    const [serverError, setServerError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

    async function onSubmit(values: LoginValues) {
        setServerError(null);
        try {
            await api.post<unknown>('/auth/login', values);
            router.replace('/dashboard');
        }catch (error) {
        if (error instanceof ApiError) {
            if (error.fields) {
                for (const [field, message] of Object.entries(error.fields)) {
                    if (field === 'email' || field === 'password') {
                        setError(field, { message });
                    }
                }
            }
            setServerError(error.message);
        } else {
            setServerError('No pudimos conectarnos con el servidor. Probá de nuevo en un momento.');
        }
    }
}

    return (
        <main className="flex min-h-screen items-center justify-center bg-brand-50 p-4">
            <div className="w-full max-w-sm space-y-6 rounded-xl border bg-white p-8 shadow-sm">
                <div className="space-y-1 text-center">
                    <h1 className="text-2xl font-bold text-brand-700">gastroOS</h1>
                    <p className="text-sm text-muted-foreground">Ingresá con tu cuenta para entrar al panel</p>
                    </div>

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            autoComplete="username"
                            aria-invalid={errors.email ? true : undefined}
                            {...register('email')}
                        />
                        {errors.email ? <p className="text-sm text-status-call">{errors.email.message}</p> : null}
                    </div>

                <div className="space-y-2">
                    <Label htmlFor="password">Contraseña</Label>
                    <Input
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        aria-invalid={errors.password ? true : undefined}
                        {...register('password')}
                    />
                    {errors.password ? <p className="text-sm text-status-call">{errors.password.message}</p> : null}
                </div>

            {serverError ? (
                <p role="alert" className="rounded-md bg-status-call/10 p-3 text-sm text-status-call">
                    {serverError}
                </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
                <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Ingresando…
                </>
            ) : (
                    'Ingresar'
                    )}
                    </Button>
                </form>
            </div>
        </main>
    );
}