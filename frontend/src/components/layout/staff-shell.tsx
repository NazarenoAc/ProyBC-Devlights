'use client';

import {
    Bell,
    BellOff,
    BellRing,
    LayoutDashboard,
    LayoutGrid,
    LogOut,
    Menu,
    Settings,
    Users,
    UtensilsCrossed,
    type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';

import { ConnectionStatus } from '@/components/layout/connection-status';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useLogout } from '@/features/auth/use-session';
import { useAlerts } from '@/features/service-requests/alerts-provider';
import { cn } from '@/lib/utils';
import { ROLE_LABELS, type SessionDto, type UserRole } from '@/types/api';

type NavItem = { href: string; label: string; icon: LucideIcon; roles: UserRole[] };

// Solo van los módulos que ya existen. Se suman a medida que se implementan.
const NAV_ITEMS: NavItem[] = [
    { href: '/dashboard', label: 'Inicio', icon: LayoutDashboard, roles: ['ADMIN', 'CASHIER'] },
    { href: '/dashboard/tables', label: 'Mesas', icon: LayoutGrid, roles: ['ADMIN', 'CASHIER'] },
    { href: '/dashboard/requests', label: 'Solicitudes', icon: Bell, roles: ['ADMIN', 'CASHIER'] },
    { href: '/dashboard/staff', label: 'Personal', icon: Users, roles: ['ADMIN'] },
    { href: '/dashboard/settings', label: 'Configuración', icon: Settings, roles: ['ADMIN'] },
    { href: '/dashboard/menu', label: 'Carta', icon: UtensilsCrossed, roles: ['ADMIN'] },
];

function isActive(pathname: string, href: string) {
    return href === '/dashboard' ? pathname === href : pathname.startsWith(href);
}

function SidebarNav({ role, onNavigate }: { role: UserRole; onNavigate?: () => void }) {
    const pathname = usePathname();
    const { pendingCount } = useAlerts();
    return (
        <nav aria-label="Navegación principal" className="flex flex-col gap-1">
            {NAV_ITEMS.filter((item) => item.roles.includes(role)).map((item) => {
                const active = isActive(pathname, item.href);
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                            active ? 'bg-brand-600 text-white' : 'text-brand-100 hover:bg-white/10',
                        )}>
                        <item.icon className="size-4" aria-hidden="true" />
                        {item.label}
                        {item.href === '/dashboard/requests' && pendingCount > 0 ? (
                            <span className="ml-auto rounded-full bg-status-call px-2 py-0.5 text-xs font-semibold text-white">
                                {pendingCount}
                                <span className="sr-only"> pendientes</span>
                            </span>
                        ) : null}
                    </Link>
                );
            })}
        </nav>
    );
}

function SoundToggle() {
    const { soundEnabled, toggleSound } = useAlerts();
    const Icon = soundEnabled ? BellRing : BellOff;
    const label = soundEnabled ? 'Sonido activado' : 'Activar sonido';
    return (
        <Button variant="outline" size="sm" onClick={toggleSound} aria-pressed={soundEnabled} title={label}>
            <Icon aria-hidden="true" />
            <span className="hidden md:inline">{label}</span>
            <span className="sr-only md:hidden">{label}</span>
        </Button>
    );
}

function Brand() {
    return <span className="text-xl font-bold text-white">gastroOS</span>;
}

export function StaffShell({ session, children }: { session: SessionDto; children: ReactNode }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const logout = useLogout();
    const { user, establishment } = session;

    return (
        <div className="flex min-h-screen bg-muted/40">
            <aside className="hidden w-60 shrink-0 flex-col gap-6 bg-brand-900 p-4 md:flex">
                <Brand />
                <SidebarNav role={user.role} />
            </aside>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetContent side="left" className="bg-brand-900 p-4 text-white">
                    <SheetTitle className="sr-only">Menú</SheetTitle>
                    <SheetDescription className="sr-only">Navegación del panel</SheetDescription>
                    <Brand />
                    <SidebarNav role={user.role} onNavigate={() => setMenuOpen(false)} />
                </SheetContent>
            </Sheet>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex items-center justify-between gap-3 border-b bg-white px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="md:hidden"
                            onClick={() => setMenuOpen(true)}
                            aria-label="Abrir menú">
                            <Menu aria-hidden="true" />
                        </Button>
                        <h1 className="truncate text-base font-semibold">{establishment.name}</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <ConnectionStatus />
                        <SoundToggle />
                        <div className="hidden text-right text-sm leading-tight sm:block">
                            <p className="font-medium">{user.name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                        <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
                        <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
                            <LogOut aria-hidden="true" />
                            Salir
                        </Button>
                    </div>
                </header>
                <main className="flex-1 p-4 md:p-6">{children}</main>
            </div>
        </div>
    );
}
