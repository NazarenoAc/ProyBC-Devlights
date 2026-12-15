'use client';

import { Plus, Users } from 'lucide-react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RequireRole } from '@/features/auth/require-role';
import { useSession } from '@/features/auth/use-session';
import { STAFF_PAGE_SIZE, useStaff, useUpdateUser } from '@/features/staff/use-staff';
import { UserFormDialog } from '@/features/staff/user-form-dialog';
import { ApiError } from '@/lib/api-client';
import { ROLE_LABELS, type UserDto } from '@/types/api';

export default function StaffPage() {
    return (
        <RequireRole roles={['ADMIN']}>
            <StaffList />
        </RequireRole>
    );
}

function StaffList() {
    const session = useSession();
    const [page, setPage] = useState(1);
    const staff = useStaff(page);
    const updateUser = useUpdateUser();

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<UserDto | null>(null);
    const [toggling, setToggling] = useState<UserDto | null>(null);
    const [toggleError, setToggleError] = useState<string | null>(null);

    const currentUserId = session.data?.user.id;
    const totalPages = staff.data ? Math.max(1, Math.ceil(staff.data.total / STAFF_PAGE_SIZE)) : 1;

    function openCreate() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(user: UserDto) {
        setEditing(user);
        setFormOpen(true);
    }

    async function confirmToggle() {
        if (!toggling) return;
        setToggleError(null);
        try {
            await updateUser.mutateAsync({ id: toggling.id, isActive: !toggling.isActive });
            setToggling(null);
        } catch (error) {
            setToggleError(error instanceof ApiError ? error.message : 'No pudimos completar la acción.');
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-2xl font-bold">Personal</h2>
                <Button onClick={openCreate}>
                    <Plus aria-hidden="true" />
                    Nuevo usuario
                </Button>
            </div>

            {staff.isPending ? <LoadingSkeleton /> : null}
            {staff.isError ? <ErrorMessage onRetry={() => void staff.refetch()} /> : null}

            {staff.data && staff.data.items.length === 0 ? (
                <EmptyState icon={Users} title="Todavía no hay personal" />
            ) : null}

            {staff.data && staff.data.items.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3">Nombre</th>
                                <th className="px-4 py-3">Email</th>
                                <th className="px-4 py-3">Rol</th>
                                <th className="px-4 py-3">Estado</th>
                                <th className="px-4 py-3 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {staff.data.items.map((user) => {
                                const isSelf = user.id === currentUserId;
                                return (
                                    <tr key={user.id} className="border-b last:border-0">
                                        <td className="px-4 py-3 font-medium">
                                            {user.name}
                                            {isSelf ? <span className="ml-2 text-xs text-muted-foreground">(vos)</span> : null}
                                        </td>
                                        <td className="px-4 py-3">{user.email}</td>
                                        <td className="px-4 py-3">{ROLE_LABELS[user.role]}</td>
                                        <td className="px-4 py-3">
                                            <Badge variant={user.isActive ? 'secondary' : 'outline'}>
                                                {user.isActive ? 'Activo' : 'Inactivo'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2">
                                                <Button variant="outline" size="sm" onClick={() => openEdit(user)}>
                                                    Editar
                                                </Button>
                                                <Button
                                                    variant={user.isActive ? 'destructive' : 'secondary'}
                                                    size="sm"
                                                    disabled={isSelf}
                                                    onClick={() => {
                                                        setToggleError(null);
                                                        setToggling(user);
                                                    }}>
                                                    {user.isActive ? 'Desactivar' : 'Activar'}
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : null}

            {totalPages > 1 ? (
                <div className="flex items-center justify-end gap-3 text-sm">
                    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                        Anterior
                    </Button>
                    <span>
                        Página {page} de {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}>
                        Siguiente
                    </Button>
                </div>
            ) : null}

            <UserFormDialog open={formOpen} onOpenChange={setFormOpen} user={editing} />

            <ConfirmDialog
                open={toggling !== null}
                onOpenChange={(open) => {
                    if (!open) setToggling(null);
                }}
                title={toggling?.isActive ? 'Desactivar usuario' : 'Activar usuario'}
                description={
                    toggleError ??
                    (toggling?.isActive
                        ? `${toggling.name} no va a poder entrar al panel hasta que lo actives de nuevo.`
                        : `${toggling?.name ?? ''} va a poder entrar al panel otra vez.`)
                }
                confirmLabel={toggling?.isActive ? 'Desactivar' : 'Activar'}
                destructive={toggling?.isActive ?? false}
                loading={updateUser.isPending}
                onConfirm={() => void confirmToggle()}
            />
        </div>
    );
}
