import { HttpError } from '../../errors/http-error.js';
import { CategoryModel } from '../categories/category.model.js';
import { EstablishmentModel } from '../establishments/establishment.model.js';
import { ProductModel } from '../products/product.model.js';
import { findPublicTable } from '../table-sessions/customer-access.service.js';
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

// Safety caps: a public route must never return an unbounded list.
const MAX_CATEGORIES = 100;
const MAX_PRODUCTS = 1000;

// The published menu of the establishment that owns this QR. Only published, not archived categories
// and products. A product that is not available still comes back, marked isAvailable: false (the screen
// shows "No disponible"). Categories without visible products are left out. Only the fields the customer needs.
export async function getPublicMenu(qrToken: string) {
  // 404 with the same generic message if the QR, the table or the establishment is out of service.
  const table = await findPublicTable(qrToken);
  const establishmentId = table.establishmentId;

  const categories = await CategoryModel.find({ establishmentId, archivedAt: null, isPublished: true })
    .sort({ sortOrder: 1, name: 1, _id: 1 })
    .limit(MAX_CATEGORIES)
    .select('name');
  if (categories.length === 0) return { categories: [] };

  const products = await ProductModel.find({
    establishmentId,
    archivedAt: null,
    isPublished: true,
    categoryId: { $in: categories.map((category) => category._id) },
  })
    .sort({ name: 1, _id: 1 })
    .limit(MAX_PRODUCTS)
    .select('categoryId name description priceMinor imageUrl isAvailable');

  const byCategory = new Map<string, ReturnType<typeof toMenuProduct>[]>();
  for (const product of products) {
    const key = product.categoryId.toString();
    const list = byCategory.get(key) ?? [];
    list.push(toMenuProduct(product));
    byCategory.set(key, list);
  }

  return {
    categories: categories
      .map((category) => ({
        id: category._id.toString(),
        name: category.name,
        products: byCategory.get(category._id.toString()) ?? [],
      }))
      .filter((category) => category.products.length > 0),
  };
}

function toMenuProduct(product: {
  _id: { toString(): string };
  name: string;
  description?: string | null | undefined;
  priceMinor: number;
  imageUrl?: string | null | undefined;
  isAvailable: boolean;
}) {
  return {
    id: product._id.toString(),
    name: product.name,
    description: product.description ?? null,
    priceMinor: product.priceMinor,
    imageUrl: product.imageUrl ?? null,
    isAvailable: product.isAvailable,
  };
}
