import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import { authenticateSocket, type SocketIdentity } from './socket-auth.js';

// Events the server publishes. Always sent AFTER the change was saved in the database.
export type SocketEvent =
  | 'service-request:created'
  | 'service-request:updated'
  | 'table-session:opened'
  | 'table-session:closed'
  | 'table:updated'
  | 'bill:updated';

const staffRoom = (establishmentId: string) => `establishment:${establishmentId}:staff`;
const customerRoom = (tableSessionId: string) => `table-session:${tableSessionId}:customer`;
const userRoom = (userId: string) => `user:${userId}`;

let io: Server | null = null;

// In production only the public address of the app can open a connection. In development any
// origin is accepted, so the panel works from localhost and from the phone on the same network.
function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  if (process.env.NODE_ENV !== 'production') return true;
  try {
    return origin === new URL(process.env.PUBLIC_APP_URL ?? '').origin;
  } catch {
    return false;
  }
}

// Shares the HTTP server with Express. Call it once, before listening.
export function attachSockets(server: HttpServer): Server {
  io = new Server(server, {
    cors: { origin: (origin, callback) => callback(null, isAllowedOrigin(origin)), credentials: true },
    allowRequest: (req, callback) => callback(null, isAllowedOrigin(req.headers.origin)),
  });

  io.use((socket, next) => void authenticateSocket(socket, next));

  io.on('connection', (socket) => {
    const identity = socket.data.identity as SocketIdentity;

    if (identity.kind === 'staff') {
      void socket.join([staffRoom(identity.establishmentId), userRoom(identity.userId)]);
      return;
    }

    void socket.join(customerRoom(identity.tableSessionId));
    // The credential expires even if the phone stays connected.
    const timer = setTimeout(() => socket.disconnect(true), Math.max(0, identity.expiresAt.getTime() - Date.now()));
    socket.on('disconnect', () => clearTimeout(timer));
  });

  return io;
}

// If the sockets were not started, publishing does nothing: the REST answer is what matters.
export function emitToStaff(establishmentId: { toString(): string }, event: SocketEvent, data: unknown): void {
  io?.to(staffRoom(establishmentId.toString())).emit(event, data);
}

export function emitToSession(tableSessionId: { toString(): string }, event: SocketEvent, data: unknown): void {
  io?.to(customerRoom(tableSessionId.toString())).emit(event, data);
}

// When a session is closed, its customers lose the real-time connection.
export function disconnectSession(tableSessionId: { toString(): string }): void {
  io?.in(customerRoom(tableSessionId.toString())).disconnectSockets(true);
}

// When a user is deactivated or changes password, their open connections are cut right away.
export function disconnectUser(userId: { toString(): string }): void {
  io?.in(userRoom(userId.toString())).disconnectSockets(true);
}

export async function closeSockets(): Promise<void> {
  await io?.close();
}
