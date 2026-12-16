import { model, Schema, type InferSchemaType } from 'mongoose';

export const PRODUCT_CURRENCY = 'ARS' as const;

const productSchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: null },
    // Money is always an integer in cents: $13.500 is stored as 1350000. Never a float.
    priceMinor: {
      type: Number,
      required: true,
      min: 0,
      max: 1_000_000_000,
      validate: { validator: Number.isSafeInteger, message: 'El precio tiene que ser un entero en centavos' },
    },
    currency: { type: String, required: true, enum: [PRODUCT_CURRENCY], default: PRODUCT_CURRENCY },
    // Only an https URL from IMAGE_ALLOWED_HOSTS (checked in the validation). The backend never downloads it.
    imageUrl: { type: String, trim: true, maxlength: 500, default: null },
    // Only published products appear in the public menu.
    isPublished: { type: Boolean, required: true, default: true },
    // A published product that is not available is shown as "No disponible".
    isAvailable: { type: Boolean, required: true, default: true },
    // Logical deletion: archived products keep their history (consumptions store a price snapshot).
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Public menu and admin list: products of one category that are not archived.
productSchema.index({ establishmentId: 1, categoryId: 1, archivedAt: 1 });

export type Product = InferSchemaType<typeof productSchema>;

export const ProductModel = model('Product', productSchema);
