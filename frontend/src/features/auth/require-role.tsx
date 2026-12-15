'use client';

import type { ReactNode } from 'react';

import { EmptyState } from '@/components/common/empty-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { useSession } from '@/features/auth/use-session';
import type { UserRole } from '@/types/api';
import { ShieldAlert } from 'lucide-react';

// Oculta la pantalla a quien no tenga el rol. Es solo comodidad: el backend es quien autoriza.
export function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
    const session = useSession();
    if (session.isPending) return <LoadingSkeleton />;
    if (!session.data || !roles.includes(session.data.user.role)) {
        return (
            <EmptyState
                icon={ShieldAlert}
                title="No tenés permiso para ver esta pantalla"
                description="Pedile acceso a un administrador del local."
            />
        );
    }
    return <>{children}</>;
}
