import type { Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { recordAudit } from '../audit/audit.service.js';
import { CategoryModel } from '../categories/category.model.js';
import { ProductModel, type Product } from './product.model.js';
import type { CreateProductInput, ListProductsQuery, UpdateProductInput } from './products.validation.js';

type Auth = Express.Request['auth'];

// Same message for a product that does not exist, is archived or belongs to another establishment.
const NOT_FOUND = 'Producto no encontrado';

export function toProductDto(product: Product & { _id: Types.ObjectId; createdAt?: Date }) {
  return {
    id: product._id.toString(),
    categoryId: product.categoryId.toString(),
    name: product.name,
    description: product.description ?? null,
    priceMinor: product.priceMinor,
    currency: product.currency,
    imageUrl: product.imageUrl ?? null,
    isPublished: product.isPublished,
    isAvailable: product.isAvailable,
    createdAt: product.createdAt?.toISOString() ?? null,
  };
}

// The category must exist, not be archived and belong to the same establishment.
async function assertCategory(auth: Auth, categoryId: string): Promise<void> {
  const exists = await CategoryModel.exists({
    _id: categoryId,
    establishmentId: auth.establishmentId,
    archivedAt: null,
  });
  if (!exists) throw new HttpError(404, 'Categoría no encontrada');
}

export async function listProducts(auth: Auth, query: ListProductsQuery) {
  const { page, limit, categoryId } = query;
  const filter = { establishmentId: auth.establishmentId, archivedAt: null, ...(categoryId && { categoryId }) };

  const [products, total] = await Promise.all([
    ProductModel.find(filter)
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ProductModel.countDocuments(filter),
  ]);
  return { items: products.map(toProductDto), total, page, limit };
}

export async function getProduct(auth: Auth, productId: string) {
  const product = await ProductModel.findOne({
    _id: productId,
    establishmentId: auth.establishmentId,
    archivedAt: null,
  });
  if (!product) throw new HttpError(404, NOT_FOUND);
  return toProductDto(product);
}

export async function createProduct(auth: Auth, input: CreateProductInput) {
  await assertCategory(auth, input.categoryId);
  const product = await new ProductModel({ establishmentId: auth.establishmentId, ...input }).save();

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'product.created',
    resourceType: 'product',
    resourceId: product._id,
    metadata: { name: product.name },
  });
  return toProductDto(product);
}

export async function updateProduct(auth: Auth, productId: string, input: UpdateProductInput) {
  if (input.categoryId) await assertCategory(auth, input.categoryId);

  const product = await ProductModel.findOneAndUpdate(
    { _id: productId, establishmentId: auth.establishmentId, archivedAt: null },
    { $set: input },
    { returnDocument: 'after', runValidators: true },
  );
  if (!product) throw new HttpError(404, NOT_FOUND);

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'product.updated',
    resourceType: 'product',
    resourceId: product._id,
    metadata: { fields: Object.keys(input) },
  });
  return toProductDto(product);
}

// Logical deletion: the product keeps its history.
export async function archiveProduct(auth: Auth, productId: string) {
  const product = await ProductModel.findOneAndUpdate(
    { _id: productId, establishmentId: auth.establishmentId, archivedAt: null },
    { $set: { archivedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!product) throw new HttpError(404, NOT_FOUND);

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'product.archived',
    resourceType: 'product',
    resourceId: product._id,
    metadata: { name: product.name },
  });
}
