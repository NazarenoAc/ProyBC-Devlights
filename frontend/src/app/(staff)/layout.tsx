'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StaffShell } from '@/components/layout/staff-shell';
import { useSession } from '@/features/auth/use-session';
import { AlertsProvider } from '@/features/service-requests/alerts-provider';
import { ApiError } from '@/lib/api-client';
import { SocketProvider } from '@/providers/socket-provider';

// Todo lo que está dentro de (staff) pide sesión. El backend vuelve a verificarla en cada pedido.
export default function StaffLayout({ children }: { children: ReactNode }) {
    const router = useRouter();
    const session = useSession();

    const unauthorized = session.error instanceof ApiError && session.error.status === 401;

    useEffect(() => {
        if (unauthorized) router.replace('/login');
    }, [unauthorized, router]);

    if (session.isPending || unauthorized) {
        return (
            <div className="mx-auto max-w-md p-8">
                <LoadingSkeleton />
            </div>
        );
    }

    if (session.isError) {
        return (
            <div className="mx-auto max-w-md p-8">
                <ErrorMessage onRetry={() => void session.refetch()} />
            </div>
        );
    }

    return (
        <SocketProvider>
            <AlertsProvider>
                <StaffShell session={session.data}>{children}</StaffShell>
            </AlertsProvider>
        </SocketProvider>
    );
}
