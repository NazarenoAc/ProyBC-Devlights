// Development seed: creates or updates YOUR test establishment with an admin and a cashier.
// Run it with: npm run seed:dev. It can be run many times and never touches other establishments.
import { z } from 'zod';

import {
  connectDatabase,
  connectionHint,
  disconnectDatabase,
  ensureIndexes,
} from './config/database.js';
import { EstablishmentModel } from './modules/establishments/establishment.model.js';
import { UserModel, type UserRole } from './modules/users/user.model.js';
import { hashPassword } from './utils/password.js';

if (process.env.NODE_ENV === 'production') {
  console.error('El seed de desarrollo no se puede correr en producción');
  process.exit(1);
}

const envSchema = z.object({
  MONGODB_URI: z.string().min(1),
  MONGODB_DB_NAME: z.string().min(1).default('gastroos_dev'),
  SEED_ESTABLISHMENT_SLUG: z.string().regex(/^[a-z0-9-]{3,60}$/),
  SEED_ESTABLISHMENT_NAME: z.string().trim().min(1).max(80).default('Local de prueba'),
  SEED_ADMIN_EMAIL: z.email(),
  SEED_ADMIN_PASSWORD: z.string().min(8),
  SEED_CASHIER_EMAIL: z.email(),
  SEED_CASHIER_PASSWORD: z.string().min(8),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const names = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))];
  console.error(`Faltan o están mal estas variables en backend/.env: ${names.join(', ')}`);
  console.error(
    'El slug va en minúsculas, números y guiones (por ejemplo naza-dev) y las contraseñas tienen mínimo 8 caracteres.',
  );
  process.exit(1);
}
const env = parsed.data;
const adminEmail = env.SEED_ADMIN_EMAIL.trim().toLowerCase();
const cashierEmail = env.SEED_CASHIER_EMAIL.trim().toLowerCase();

if (adminEmail === cashierEmail) {
  console.error('SEED_ADMIN_EMAIL y SEED_CASHIER_EMAIL tienen que ser distintos');
  process.exit(1);
}

try {
  await connectDatabase(env.MONGODB_URI, env.MONGODB_DB_NAME);
} catch (err) {
  console.error(`No se pudo conectar a MongoDB: ${connectionHint(err)}`);
  process.exit(1);
}

class SeedError extends Error {}

try {
  await ensureIndexes();

  // Before writing anything: the emails cannot belong to someone else's establishment.
  const current = await EstablishmentModel.findOne({ slug: env.SEED_ESTABLISHMENT_SLUG }).select('_id');
  for (const email of [adminEmail, cashierEmail]) {
    const user = await UserModel.findOne({ email }).select('establishmentId');
    if (user && (!current || !user.establishmentId.equals(current._id))) {
      throw new SeedError(`El email ${email} ya lo usa otro local. Poné otro en backend/.env.`);
    }
  }

  const establishment = await EstablishmentModel.findOneAndUpdate(
    { slug: env.SEED_ESTABLISHMENT_SLUG },
    { $setOnInsert: { name: env.SEED_ESTABLISHMENT_NAME } },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  );

  // Creates the user, or resets its password and role if it already exists in this establishment.
  async function upsertUser(email: string, password: string, role: UserRole, name: string) {
    const result = await UserModel.updateOne(
      { email },
      {
        $set: { passwordHash: await hashPassword(password), role, isActive: true },
        $setOnInsert: { establishmentId: establishment._id, name },
      },
      { upsert: true, runValidators: true },
    );
    return result.upsertedCount > 0 ? 'creado' : 'actualizado';
  }

  const admin = await upsertUser(adminEmail, env.SEED_ADMIN_PASSWORD, 'ADMIN', 'Administrador');
  const cashier = await upsertUser(cashierEmail, env.SEED_CASHIER_PASSWORD, 'CASHIER', 'Cajero');

  console.log(`Local "${establishment.name}" (${establishment.slug}): listo`);
  console.log(`Admin  ${adminEmail}: ${admin}`);
  console.log(`Cajero ${cashierEmail}: ${cashier}`);
} catch (err) {
  if (err instanceof SeedError) {
    console.error(err.message);
  } else {
    console.error('El seed falló:', err instanceof Error ? err.message : err);
  }
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
