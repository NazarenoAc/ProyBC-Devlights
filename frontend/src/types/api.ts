export type UserRole = 'ADMIN' | 'CASHIER';

export type UserDto = {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    createdAt: string | null;
};

export type EstablishmentDto = {
    id: string;
    name: string;
    slug: string;
    timezone: string;
    logoUrl: string | null;
    brandColor: string | null;
};

export type SessionDto = {
    user: UserDto;
    establishment: EstablishmentDto;
};

export type Paginated<T> = {
    items: T[];
    total: number;
    page: number;
    limit: number;
};

export type DashboardOverview = {
    totalTables: number;
    enabledTables: number;
    availableTables: number;
    occupiedTables: number;
    inactiveTables: number;
    totalCapacity: number;
    occupancyPercent: number;
    activeSessions: number;
    pendingAdmissions: number;
};

export const ROLE_LABELS: Record<UserRole, string> = {
    ADMIN: 'Administrador',
    CASHIER: 'Cajero',
};
