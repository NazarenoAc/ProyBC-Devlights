import mongoose from 'mongoose';

export async function connectDatabase(uri: string, dbName: string): Promise<void> {
  mongoose.connection.on('disconnected', () => console.warn('Se perdió la conexión con MongoDB'));
  mongoose.connection.on('reconnected', () => console.log('Reconectado a MongoDB'));

  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10_000 });

  // Never print the URI: it contains the password.
  console.log(`Conectado correctamente a MongoDB Atlas (base: ${dbName})`);
}

export function isDatabaseReady(): boolean {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
