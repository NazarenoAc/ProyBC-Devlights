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

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'INACTIVE';

export type TableActiveSession = {
    id: string;
    openedAt: string;
    guestCount: number | null;
    openingSource: 'QR' | 'STAFF';
};

export type TableDto = {
    id: string;
    number: number;
    name: string | null;
    capacity: number;
    sector: string | null;
    status: TableStatus;
    isActive: boolean;
    activeSession: TableActiveSession | null;
    qrToken: string;
    qrUrl: string;
    createdAt: string | null;
};

export type TableSessionDto = {
    id: string;
    tableId: string;
    status: 'ACTIVE' | 'CLOSED';
    openingSource: 'QR' | 'STAFF';
    openedAt: string;
    closedAt: string | null;
    guestCount: number | null;
};

export type TableAdmissionDto = {
    pin: string;
    expiresAt: string;
    tableSessionId: string | null;
};

export const ROLE_LABELS: Record<UserRole, string> = {
    ADMIN: 'Administrador',
    CASHIER: 'Cajero',
};
