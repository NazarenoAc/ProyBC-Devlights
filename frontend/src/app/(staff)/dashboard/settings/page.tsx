'use client';

import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { RequireRole } from '@/features/auth/require-role';
import { useSession } from '@/features/auth/use-session';
import { EstablishmentForm } from '@/features/settings/establishment-form';

export default function SettingsPage() {
    return (
        <RequireRole roles={['ADMIN']}>
            <SettingsContent />
        </RequireRole>
    );
}

function SettingsContent() {
    const session = useSession();

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">Configuración</h2>
            {session.data ? <EstablishmentForm establishment={session.data.establishment} /> : <LoadingSkeleton rows={2} />}
        </div>
    );
}
