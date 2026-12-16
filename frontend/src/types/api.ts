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

export type ActivityAction =
    | 'table-session.opened'
    | 'table-session.closed'
    | 'service-request.created'
    | 'service-request.accepted'
    | 'service-request.resolved'
    | 'service-request.cancelled';

export type DashboardActivityItem = {
    id: string;
    action: ActivityAction;
    actorType: 'USER' | 'CUSTOMER' | 'SYSTEM';
    tableNumber: number | null;
    requestType: 'CALL_WAITER' | 'REQUEST_BILL' | null;
    createdAt: string | null;
};

export const ROLE_LABELS: Record<UserRole, string> = {
    ADMIN: 'Administrador',
    CASHIER: 'Cajero',
};
