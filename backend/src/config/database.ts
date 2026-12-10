import mongoose from 'mongoose';

export async function connectDatabase(uri: string, dbName: string): Promise<void> {
  mongoose.connection.on('disconnected', () => console.warn('Se perdió la conexión con MongoDB'));
  mongoose.connection.on('reconnected', () => console.log('Reconectado a MongoDB'));

  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10_000 });

  // Never print the URI: it contains the password.
  console.log(`Conectado correctamente a MongoDB Atlas (base: ${dbName})`);
}

// Creates the indexes of every loaded model, before the server accepts requests.
// It never drops indexes: the database is shared and other branches may have their own.
export async function ensureIndexes(): Promise<void> {
  await Promise.all(Object.values(mongoose.connection.models).map((model) => model.init()));
}

// Turns a connection error into the most likely cause, without printing the URI.
export function connectionHint(err: unknown): string {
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

export async function disconnectDatabase(): Promise<void> {
  // An intentional disconnect is not a lost connection.
  mongoose.connection.removeAllListeners('disconnected');
  await mongoose.disconnect();
}
