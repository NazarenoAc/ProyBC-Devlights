'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { useSession } from '@/features/auth/use-session';
import { ApiError } from '@/lib/api-client';
import { SocketProvider } from '@/providers/socket-provider';

// The monitor is opened by staff who are logged in. Waiters have no account and no device.
// The session lasts one shift (12 h): after that it goes back to the login.
export default function MonitorLayout({ children }: { children: ReactNode }) {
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
    return <SocketProvider>{children}</SocketProvider>;
}
