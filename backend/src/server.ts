import { createServer } from 'node:http';

import { app } from './app.js';
import {
  connectDatabase,
  connectionHint,
  disconnectDatabase,
  ensureIndexes,
} from './config/database.js';
import { attachSockets, closeSockets } from './sockets/index.js';

const PORT = Number(process.env.PORT ?? 4000);
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME ?? 'gastroos_dev';

if (!MONGODB_URI) {
  console.error('Falta MONGODB_URI en backend/.env');
  process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('Falta JWT_SECRET en backend/.env (mínimo 32 caracteres). Generalo con:');
  console.error(`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`);
  process.exit(1);
}

if (!process.env.PIN_SECRET || process.env.PIN_SECRET.length < 32) {
  console.error('Falta PIN_SECRET en backend/.env (mínimo 32 caracteres). Generalo con:');
  console.error(`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`);
  process.exit(1);
}

if (!process.env.PUBLIC_APP_URL) {
  console.error('Falta PUBLIC_APP_URL en backend/.env (por ejemplo http://192.168.0.15:3000, con la IP de tu PC).');
  process.exit(1);
}

try {
  await connectDatabase(MONGODB_URI, MONGODB_DB_NAME);
} catch (err) {
  console.error(`No se pudo conectar a MongoDB: ${connectionHint(err)}`);
  process.exit(1);
}

try {
  await ensureIndexes();
} catch (err) {
  console.error('No se pudieron crear los índices de la base:', err instanceof Error ? err.message : err);
  process.exit(1);
}

// Express and Socket.IO share the same HTTP server.
const server = createServer(app);
attachSockets(server);
server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

async function shutdown(): Promise<void> {
  console.log('Apagando el servidor...');
  // Closes the real-time connections and the HTTP server.
  await closeSockets();
  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
