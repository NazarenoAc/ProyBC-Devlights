import type { Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { hashPassword } from '../../utils/password.js';
import { disconnectUser } from '../../sockets/index.js';
import { recordAudit } from '../audit/audit.service.js';
import { UserModel, type User } from './user.model.js';
import type { CreateUserInput, UpdateUserInput } from './users.validation.js';

type Auth = Express.Request['auth'];

export function toUserDto(user: User & { _id: Types.ObjectId; createdAt?: Date }) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt?.toISOString() ?? null,
  };
}

function isDuplicateKey(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === 11000;
}

export async function listUsers(auth: Auth, page: number, limit: number) {
  const filter = { establishmentId: auth.establishmentId };
  const [users, total] = await Promise.all([
    UserModel.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    UserModel.countDocuments(filter),
  ]);
  return { items: users.map(toUserDto), total, page, limit };
}

export async function createUser(auth: Auth, input: CreateUserInput) {
  try {
    const user = await new UserModel({
      establishmentId: auth.establishmentId,
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: input.role,
    }).save();

    await recordAudit({
      establishmentId: auth.establishmentId,
      actorType: 'USER',
      actorId: auth.userId,
      action: 'user.created',
      resourceType: 'user',
      resourceId: user._id,
      metadata: { role: user.role },
    });
    return toUserDto(user);
  } catch (err) {
    if (isDuplicateKey(err)) throw new HttpError(409, 'Ya existe un usuario con ese email');
    throw err;
  }
}

export async function updateUser(auth: Auth, userId: string, input: UpdateUserInput) {
  // So an admin cannot lock themselves out of their own establishment.
  if (auth.userId.equals(userId) && (input.isActive === false || input.role === 'CASHIER')) {
    throw new HttpError(409, 'No podés desactivarte ni quitarte el rol de admin a vos mismo');
  }

  const { password, ...fields } = input;
  const changes: Record<string, unknown> = password
    ? { ...fields, passwordHash: await hashPassword(password) }
    : fields;
  // A new password or a deactivation closes the user's open sessions on every device.
  if (password || input.isActive === false) changes.sessionsValidFrom = new Date();

  // Filtering by establishmentId: a user from another establishment answers 404, as if it did not exist.
  const user = await UserModel.findOneAndUpdate(
    { _id: userId, establishmentId: auth.establishmentId },
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  );
  if (!user) throw new HttpError(404, 'Usuario no encontrado');
  // Same moment as sessionsValidFrom: the open real-time connections of that user are closed too.
  if (password || input.isActive === false) disconnectUser(user._id);

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'user.updated',
    resourceType: 'user',
    resourceId: user._id,
    metadata: { fields: Object.keys(input) },
  });
  return toUserDto(user);
}
