import type { Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { recordAudit } from '../audit/audit.service.js';
import { EstablishmentModel, type Establishment } from './establishment.model.js';
import type { UpdateEstablishmentInput } from './establishments.validation.js';

export function toEstablishmentDto(establishment: Establishment & { _id: Types.ObjectId }) {
  return {
    id: establishment._id.toString(),
    name: establishment.name,
    slug: establishment.slug,
    timezone: establishment.timezone,
    logoUrl: establishment.logoUrl ?? null,
    brandColor: establishment.brandColor ?? null,
  };
}

export async function getEstablishment(auth: Express.Request['auth']) {
  const establishment = await EstablishmentModel.findById(auth.establishmentId);
  if (!establishment) throw new HttpError(404, 'Local no encontrado');
  return toEstablishmentDto(establishment);
}

export async function updateEstablishment(auth: Express.Request['auth'], input: UpdateEstablishmentInput) {
  const establishment = await EstablishmentModel.findByIdAndUpdate(
    auth.establishmentId,
    { $set: input },
    { returnDocument: 'after', runValidators: true },
  );
  if (!establishment) throw new HttpError(404, 'Local no encontrado');

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'establishment.updated',
    resourceType: 'establishment',
    resourceId: establishment._id,
    metadata: { fields: Object.keys(input) },
  });
  return toEstablishmentDto(establishment);
}
