import { model, Schema, type InferSchemaType } from 'mongoose';

export const DEFAULT_TIMEZONE = 'America/Argentina/Buenos_Aires';

const establishmentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // Unique index: identifies each establishment (the dev seed finds "its" establishment by slug).
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 60 },
    timezone: { type: String, required: true, default: DEFAULT_TIMEZONE },
    logoUrl: { type: String, default: null },
    brandColor: { type: String, default: null },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true },
);

export type Establishment = InferSchemaType<typeof establishmentSchema>;

export const EstablishmentModel = model('Establishment', establishmentSchema);
