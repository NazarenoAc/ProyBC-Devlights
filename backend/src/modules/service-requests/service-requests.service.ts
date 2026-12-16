import type { ClientSession, Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { emitToSession, emitToStaff } from '../../sockets/index.js';
import { withTableLock } from '../../utils/with-table-lock.js';
import { recordAudit } from '../audit/audit.service.js';
import { TableSessionModel } from '../table-sessions/table-session.model.js';
import { TableModel } from '../tables/table.model.js';
import {
  ServiceRequestModel,
  type ServiceRequest,
  type ServiceRequestStatus,
  type ServiceRequestType,
} from './service-request.model.js';
import type { ListServiceRequestsQuery } from './service-requests.validation.js';

type Auth = Express.Request['auth'];
type Customer = Express.Request['customer'];
type RequestDoc = ServiceRequest & { _id: Types.ObjectId };
type TableInfo = { number: number; name?: string | null };

const iso = (date: Date | null | undefined) => date?.toISOString() ?? null;

// What the customer sees: only the state. Never who attended or any staff data.
export function toCustomerRequestDto(request: RequestDoc) {
  return {
    id: request._id.toString(),
    type: request.type,
    status: request.status,
    requestedAt: request.requestedAt.toISOString(),
    acceptedAt: iso(request.acceptedAt),
    resolvedAt: iso(request.resolvedAt),
  };
}

// What the cashier sees: the table the request comes from and the times of each step.
export function toStaffRequestDto(request: RequestDoc, table: TableInfo) {
  return {
    ...toCustomerRequestDto(request),
    tableId: request.tableId.toString(),
    tableNumber: table.number,
    tableName: table.name ?? null,
    tableSessionId: request.tableSessionId.toString(),
    cancelledAt: iso(request.cancelledAt),
    cancellationReason: request.cancellationReason ?? null,
  };
}

async function toStaffRequestDtos(establishmentId: Types.ObjectId, requests: RequestDoc[]) {
  const tableIds = [...new Set(requests.map((request) => request.tableId.toString()))];
  const tables = await TableModel.find({ _id: { $in: tableIds }, establishmentId }).select('number name');
  const byId = new Map(tables.map((table) => [table._id.toString(), table]));
  return requests.flatMap((request) => {
    const table = byId.get(request.tableId.toString());
    return table ? [toStaffRequestDto(request, table)] : [];
  });
}

// Tells the cashier's screens and the devices of that table. Always after the change was saved.
function publishUpdate(request: RequestDoc, table: TableInfo, event: 'service-request:created' | 'service-request:updated') {
  emitToStaff(request.establishmentId, event, toStaffRequestDto(request, table));
  emitToSession(request.tableSessionId, 'service-request:updated', toCustomerRequestDto(request));
}

// A customer presses "Llamar al mozo" or "Pedir la cuenta". If that session already has one open of
// the same type, the open one comes back: nothing new is created and nobody gets another alert.
export async function createServiceRequest(customer: Customer, type: ServiceRequestType) {
  const result = await withTableLock(
    { establishmentId: customer.establishmentId, tableId: customer.tableId },
    async (table, session) => {
      // The session may have been closed between the credential check and this lock.
      const sessionOpen = await TableSessionModel.exists({
        _id: customer.tableSessionId,
        establishmentId: customer.establishmentId,
        tableId: table._id,
        status: 'ACTIVE',
      }).session(session);
      if (!sessionOpen) throw new HttpError(401, 'La sesión de la mesa ya terminó');

      const filter = {
        establishmentId: customer.establishmentId,
        tableSessionId: customer.tableSessionId,
        type,
        isOpen: true,
      };
      const existing = await ServiceRequestModel.findOne(filter).session(session);
      if (existing) return { request: existing, table, created: false };

      const [created] = await ServiceRequestModel.create(
        [{ establishmentId: customer.establishmentId, tableId: table._id, tableSessionId: customer.tableSessionId, type }],
        { session },
      );
      if (!created) throw new Error('No se pudo crear la solicitud');

      await recordAudit(
        {
          establishmentId: customer.establishmentId,
          actorType: 'CUSTOMER',
          action: 'service-request.created',
          resourceType: 'service-request',
          resourceId: created._id,
          metadata: { type, tableNumber: table.number },
        },
        session,
      );
      return { request: created, table, created: true };
    },
  );

  if (result.created) publishUpdate(result.request, result.table, 'service-request:created');
  return { request: toCustomerRequestDto(result.request), created: result.created };
}

// For each type, the last thing this session asked: the open one, or how the last one ended.
export async function getCurrentRequests(customer: Customer) {
  const recent = await ServiceRequestModel.find({
    establishmentId: customer.establishmentId,
    tableSessionId: customer.tableSessionId,
  })
    .sort({ requestedAt: -1 })
    .limit(20);

  const requests: Record<ServiceRequestType, ReturnType<typeof toCustomerRequestDto> | null> = {
    CALL_WAITER: null,
    REQUEST_BILL: null,
  };
  for (const request of recent) {
    requests[request.type] ??= toCustomerRequestDto(request);
  }
  return { requests };
}

// The cashier's list. By default the open ones, the oldest first (the ones waiting the longest).
export async function listServiceRequests(auth: Auth, query: ListServiceRequestsQuery) {
  const { scope, page, limit } = query;
  const filter = { establishmentId: auth.establishmentId, ...(scope === 'open' ? { isOpen: true } : {}) };

  const [requests, total] = await Promise.all([
    ServiceRequestModel.find(filter)
      .sort({ requestedAt: scope === 'open' ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ServiceRequestModel.countDocuments(filter),
  ]);
  return { items: await toStaffRequestDtos(auth.establishmentId, requests), total, page, limit };
}

interface Transition {
  from: ServiceRequestStatus[];
  action: string;
  conflict: string;
  changes: (now: Date, auth: Auth) => Record<string, unknown>;
}

// Moves a request to its next state. The filter on the current state is what makes it safe: if two
// people press at the same time, only one of them finds the request in the expected state.
async function changeStatus(auth: Auth, requestId: string, transition: Transition) {
  const found = await ServiceRequestModel.findOne({ _id: requestId, establishmentId: auth.establishmentId }).select(
    'tableId',
  );
  if (!found) throw new HttpError(404, 'Solicitud no encontrada');

  const { request, table } = await withTableLock(
    { establishmentId: auth.establishmentId, tableId: found.tableId },
    async (lockedTable, session) => {
      const updated = await ServiceRequestModel.findOneAndUpdate(
        { _id: found._id, establishmentId: auth.establishmentId, status: { $in: transition.from } },
        { $set: transition.changes(new Date(), auth) },
        { session, returnDocument: 'after' },
      );
      if (!updated) throw new HttpError(409, transition.conflict);

      await recordAudit(
        {
          establishmentId: auth.establishmentId,
          actorType: 'USER',
          actorId: auth.userId,
          action: transition.action,
          resourceType: 'service-request',
          resourceId: updated._id,
          metadata: { type: updated.type, tableNumber: lockedTable.number },
        },
        session,
      );
      return { request: updated, table: lockedTable };
    },
  );

  publishUpdate(request, table, 'service-request:updated');
  return toStaffRequestDto(request, table);
}

// «Enviar mozo»: the cashier told the waiter.
export function acceptServiceRequest(auth: Auth, requestId: string) {
  return changeStatus(auth, requestId, {
    from: ['PENDING'],
    action: 'service-request.accepted',
    conflict: 'La solicitud ya no está pendiente',
    changes: (now, user) => ({ status: 'IN_PROGRESS', acceptedAt: now, acceptedBy: user.userId }),
  });
}

// «Marcar atendida»: the waiter reported back. For the bill it means it was brought, not paid.
export function resolveServiceRequest(auth: Auth, requestId: string) {
  return changeStatus(auth, requestId, {
    from: ['IN_PROGRESS'],
    action: 'service-request.resolved',
    conflict: 'La solicitud no está en curso. Primero tenés que enviar al mozo.',
    changes: (now, user) => ({ status: 'RESOLVED', isOpen: false, resolvedAt: now, resolvedBy: user.userId }),
  });
}

export function cancelServiceRequest(auth: Auth, requestId: string, reason: string) {
  return changeStatus(auth, requestId, {
    from: ['PENDING', 'IN_PROGRESS'],
    action: 'service-request.cancelled',
    conflict: 'La solicitud ya estaba cerrada',
    changes: (now, user) => ({
      status: 'CANCELLED',
      isOpen: false,
      cancelledAt: now,
      cancelledBy: user.userId,
      cancellationReason: reason,
    }),
  });
}

// FABRI-12. Called by closeSession INSIDE its transaction: freeing a table cancels what it still had
// open, so no request can outlive its session. Returns the ids, to announce them after the commit.
export async function cancelOpenRequestsOfSession(
  auth: Auth,
  tableSessionId: Types.ObjectId,
  session: ClientSession,
): Promise<Types.ObjectId[]> {
  const open = await ServiceRequestModel.find({
    establishmentId: auth.establishmentId,
    tableSessionId,
    isOpen: true,
  })
    .select('_id')
    .session(session);
  if (open.length === 0) return [];

  const ids = open.map((request) => request._id);
  await ServiceRequestModel.updateMany(
    { _id: { $in: ids }, establishmentId: auth.establishmentId, isOpen: true },
    {
      $set: {
        status: 'CANCELLED',
        isOpen: false,
        cancelledAt: new Date(),
        cancelledBy: auth.userId,
        cancellationReason: 'Se liberó la mesa',
      },
    },
    { session },
  );
  for (const id of ids) {
    await recordAudit(
      {
        establishmentId: auth.establishmentId,
        actorType: 'USER',
        actorId: auth.userId,
        action: 'service-request.cancelled',
        resourceType: 'service-request',
        resourceId: id,
        metadata: { reason: 'table-freed' },
      },
      session,
    );
  }
  return ids;
}

// After the commit of closeSession: the cashier's screens see those requests as cancelled.
export async function announceCancelledRequests(establishmentId: Types.ObjectId, ids: Types.ObjectId[]) {
  if (ids.length === 0) return;
  const requests = await ServiceRequestModel.find({ _id: { $in: ids }, establishmentId });
  for (const dto of await toStaffRequestDtos(establishmentId, requests)) {
    emitToStaff(establishmentId, 'service-request:updated', dto);
  }
}
