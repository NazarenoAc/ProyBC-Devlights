import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';

const PORT = Number(process.env.PORT ?? 4000);
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME ?? 'gastroos_dev';

if (!MONGODB_URI) {
  console.error('Falta MONGODB_URI en backend/.env');
  process.exit(1);
}

function connectionHint(err: unknown): string {
  const message = err instanceof Error ? err.message : '';
  if (/bad auth|authentication failed/i.test(message)) {
    return 'usuario o contraseña incorrectos en MONGODB_URI';
  }
  if (/ENOTFOUND|querySrv/i.test(message)) {
    return 'no se encontró el cluster, revisá MONGODB_URI y tu conexión a internet';
  }
  if (err instanceof Error && err.name === 'MongooseServerSelectionError') {
    return 'tu IP no está habilitada en Network Access de Atlas';
  }
  return 'revisá MONGODB_URI en backend/.env';
}

try {
  await connectDatabase(MONGODB_URI, MONGODB_DB_NAME);
} catch (err) {
  console.error(`No se pudo conectar a MongoDB: ${connectionHint(err)}`);
  process.exit(1);
}

const server = app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

async function shutdown(): Promise<void> {
  console.log('Apagando el servidor...');
  server.close();
  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
