import { model, Schema, type InferSchemaType } from 'mongoose';

// A group of products in the menu ("Entradas", "Bebidas"...). Each establishment has its own.
const categorySchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // Lower numbers show first in the menu.
    sortOrder: { type: Number, required: true, default: 0, min: 0, max: 9999 },
    // Only published categories appear in the public menu.
    isPublished: { type: Boolean, required: true, default: true },
    // Logical deletion: archived categories are kept but never shown or used again.
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Menu of one establishment: categories that are not archived, in display order.
categorySchema.index({ establishmentId: 1, archivedAt: 1, sortOrder: 1 });

export type Category = InferSchemaType<typeof categorySchema>;

export const CategoryModel = model('Category', categorySchema);
