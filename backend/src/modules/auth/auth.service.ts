import mongoose from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { EstablishmentModel } from '../establishments/establishment.model.js';
import { toEstablishmentDto } from '../establishments/establishments.service.js';
import { UserModel } from '../users/user.model.js';
import { toUserDto } from '../users/users.service.js';
import { signSessionToken } from './auth.token.js';
import type { LoginInput, RegisterInput } from './auth.validation.js';

// "Café Central" -> "cafe-central"
function toSlug(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'local';
}

function duplicatedField(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err && err.code === 11000) {
    const keyPattern = (err as { keyPattern?: Record<string, unknown> }).keyPattern ?? {};
    return Object.keys(keyPattern)[0];
  }
  return undefined;
}

// Creates an establishment and its first admin together: either both are saved or neither.
export async function registerEstablishment(input: RegisterInput) {
  const passwordHash = await hashPassword(input.password);

  try {
    return await mongoose.connection.transaction(async (session) => {
      const establishment = await new EstablishmentModel({
        name: input.establishmentName,
        slug: toSlug(input.establishmentName),
      }).save({ session });

      const user = await new UserModel({
        establishmentId: establishment._id,
        name: input.name,
        email: input.email,
        passwordHash,
        role: 'ADMIN',
      }).save({ session });

      return {
        user: toUserDto(user),
        establishment: toEstablishmentDto(establishment),
      };
    });
  } catch (err) {
    const field = duplicatedField(err);
    if (field === 'email') throw new HttpError(409, 'Ya existe un usuario con ese email');
    if (field === 'slug') throw new HttpError(409, 'Ya existe un local con ese nombre');
    throw err;
  }
}

const INVALID_LOGIN = 'Email o contraseña incorrectos';
let dummyHash: Promise<string> | undefined;

// Returns the session token and the logged-in user. The error never says which part was wrong.
export async function login(input: LoginInput) {
  const user = await UserModel.findOne({
    email: input.email.toLowerCase(),
  }).select('+passwordHash');
  if (!user) {
    // Same work as a real check, so the response time does not reveal which emails exist.
    await verifyPassword(await (dummyHash ??= hashPassword('dummy-password')), input.password);
    throw new HttpError(401, INVALID_LOGIN);
  }

  const passwordOk = await verifyPassword(user.passwordHash, input.password);
  const establishment = await EstablishmentModel.findOne({
    _id: user.establishmentId,
    isActive: true,
  });
  if (!passwordOk || !user.isActive || !establishment) {
    throw new HttpError(401, INVALID_LOGIN);
  }

  return {
    token: await signSessionToken(user._id.toString()),
    session: {
      user: toUserDto(user),
      establishment: toEstablishmentDto(establishment),
    },
  };
}

export async function getSession(auth: Express.Request['auth']) {
  const [user, establishment] = await Promise.all([
    UserModel.findById(auth.userId),
    EstablishmentModel.findById(auth.establishmentId),
  ]);
  if (!user || !establishment) throw new HttpError(401, 'Tenés que iniciar sesión');
  return {
    user: toUserDto(user),
    establishment: toEstablishmentDto(establishment),
  };
}
