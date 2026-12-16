export type ServiceRequestType = 'CALL_WAITER' | 'REQUEST_BILL';
export type ServiceRequestStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED';

// What the customer's phone receives: only the state.
export type CustomerServiceRequest = {
    id: string;
    type: ServiceRequestType;
    status: ServiceRequestStatus;
    requestedAt: string;
    acceptedAt: string | null;
    resolvedAt: string | null;
};

// What the cashier receives: also the table it comes from.
export type StaffServiceRequest = CustomerServiceRequest & {
    tableId: string;
    tableNumber: number;
    tableName: string | null;
    tableSessionId: string;
    cancelledAt: string | null;
    cancellationReason: string | null;
};
