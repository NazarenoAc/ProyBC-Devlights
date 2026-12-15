import { HttpError } from '../../errors/http-error.js';
import { EstablishmentModel } from '../establishments/establishment.model.js';
import { TableModel } from '../tables/table.model.js';

// Same message for an unknown QR, a disabled table and an archived table:
// the public route must never tell which case it is.
const NOT_FOUND = 'Mesa no encontrada';

export async function getPublicTable(qrToken: string) {
  const table = await TableModel.findOne({
    qrToken,
    archivedAt: null,
    isActive: true,
  }).select('number name establishmentId');
  if (!table) throw new HttpError(404, NOT_FOUND);

  const establishment = await EstablishmentModel.findOne({
    _id: table.establishmentId,
    isActive: true,
  }).select('name logoUrl brandColor');
  if (!establishment) throw new HttpError(404, NOT_FOUND);

  // Only what the customer needs: the table and the brand of the establishment.
  return {
    table: {
      number: table.number,
      name: table.name ?? null,
    },
    establishment: {
      name: establishment.name,
      logoUrl: establishment.logoUrl ?? null,
      brandColor: establishment.brandColor ?? null,
    },
  };
}
