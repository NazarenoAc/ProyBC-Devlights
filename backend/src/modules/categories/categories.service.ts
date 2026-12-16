import type { Types } from 'mongoose';

import { HttpError } from '../../errors/http-error.js';
import { recordAudit } from '../audit/audit.service.js';
import { ProductModel } from '../products/product.model.js';
import { CategoryModel, type Category } from './category.model.js';
import type { CreateCategoryInput, UpdateCategoryInput } from './categories.validation.js';

type Auth = Express.Request['auth'];

// Same message for a category that does not exist, is archived or belongs to another establishment.
const NOT_FOUND = 'Categoría no encontrada';

export function toCategoryDto(category: Category & { _id: Types.ObjectId; createdAt?: Date }) {
  return {
    id: category._id.toString(),
    name: category.name,
    sortOrder: category.sortOrder,
    isPublished: category.isPublished,
    createdAt: category.createdAt?.toISOString() ?? null,
  };
}

// Categories in menu order. Archived ones never come back.
export async function listCategories(auth: Auth, page: number, limit: number) {
  const filter = { establishmentId: auth.establishmentId, archivedAt: null };
  const [categories, total] = await Promise.all([
    CategoryModel.find(filter)
      .sort({ sortOrder: 1, name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    CategoryModel.countDocuments(filter),
  ]);
  return { items: categories.map(toCategoryDto), total, page, limit };
}

// Filtering by establishmentId: a category from another establishment answers 404, as if it did not exist.
export async function getCategory(auth: Auth, categoryId: string) {
  const category = await CategoryModel.findOne({
    _id: categoryId,
    establishmentId: auth.establishmentId,
    archivedAt: null,
  });
  if (!category) throw new HttpError(404, NOT_FOUND);
  return toCategoryDto(category);
}

export async function createCategory(auth: Auth, input: CreateCategoryInput) {
  const category = await new CategoryModel({
    establishmentId: auth.establishmentId,
    ...input,
  }).save();

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'category.created',
    resourceType: 'category',
    resourceId: category._id,
    metadata: { name: category.name },
  });
  return toCategoryDto(category);
}

export async function updateCategory(auth: Auth, categoryId: string, input: UpdateCategoryInput) {
  const category = await CategoryModel.findOneAndUpdate(
    { _id: categoryId, establishmentId: auth.establishmentId, archivedAt: null },
    { $set: input },
    { returnDocument: 'after', runValidators: true },
  );
  if (!category) throw new HttpError(404, NOT_FOUND);

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'category.updated',
    resourceType: 'category',
    resourceId: category._id,
    metadata: { fields: Object.keys(input) },
  });
  return toCategoryDto(category);
}

// Logical deletion. A category that still has products cannot be archived, so no product is left
// in a category that no longer exists in the menu.
export async function archiveCategory(auth: Auth, categoryId: string) {
  const category = await CategoryModel.findOne({
    _id: categoryId,
    establishmentId: auth.establishmentId,
    archivedAt: null,
  }).select('name');
  if (!category) throw new HttpError(404, NOT_FOUND);

  const hasProducts = await ProductModel.exists({
    establishmentId: auth.establishmentId,
    categoryId: category._id,
    archivedAt: null,
  });
  if (hasProducts) {
    throw new HttpError(409, 'La categoría tiene productos. Archivalos o pasalos a otra categoría antes de archivarla');
  }

  await CategoryModel.updateOne(
    { _id: category._id, establishmentId: auth.establishmentId, archivedAt: null },
    { $set: { archivedAt: new Date() } },
  );

  await recordAudit({
    establishmentId: auth.establishmentId,
    actorType: 'USER',
    actorId: auth.userId,
    action: 'category.archived',
    resourceType: 'category',
    resourceId: category._id,
    metadata: { name: category.name },
  });
}
