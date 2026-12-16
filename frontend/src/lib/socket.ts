import { io, type Socket } from 'socket.io-client';

type SocketAuth = { role: 'staff' } | { role: 'customer'; qrToken: string };

// By default it connects to the same origin and Next.js forwards /socket.io to the backend, so the
// cookies travel like in any other request. NEXT_PUBLIC_SOCKET_URL is only for when it does not
// go through Next.js. The server decides which room each connection joins, never the browser.
export function createSocket(auth: SocketAuth): Socket {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL;
    const options = { auth, withCredentials: true };
    return url ? io(url, options) : io(options);
}
