import { z } from 'zod';

import { objectId, paginationQuery } from '../../middlewares/validate.js';
import { optionalPlainText, plainText } from '../../utils/plain-text.js';

// Hosts allowed for product photos, from IMAGE_ALLOWED_HOSTS (comma separated, e.g. "images.unsplash.com").
// Read on every check so a restart is the only thing needed after changing .env. If it is empty, no image is accepted.
function allowedImageHosts(): string[] {
  return (process.env.IMAGE_ALLOWED_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

// Only https, no user:password in the URL and an exact host from the list (not "ends with").
// The backend only stores this text: it never downloads the image.
function isAllowedImageUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === 'https:' && !url.username && !url.password && allowedImageHosts().includes(url.hostname);
}

// An empty value clears the image (null).
const imageUrl = z
  .string()
  .trim()
  .max(500, 'La URL de la imagen no puede superar los 500 caracteres')
  .refine(
    (value) => value === '' || isAllowedImageUrl(value),
    'La imagen tiene que ser una URL https de un dominio permitido',
  )
  .transform((value) => (value === '' ? null : value));

// Money is always an integer in cents (the screen converts pesos to cents), never a float.
const priceMinor = z
  .number()
  .int('El precio tiene que ser un entero en centavos')
  .min(0, 'El precio no puede ser negativo')
  .max(1_000_000_000, 'El precio es demasiado alto');

export const createProductSchema = z.object({
  categoryId: objectId,
  name: plainText(80, 'El nombre'),
  description: optionalPlainText(300, 'La descripción').optional(),
  priceMinor,
  imageUrl: imageUrl.optional(),
  isPublished: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
});

export const updateProductSchema = z
  .object({
    categoryId: objectId.optional(),
    name: plainText(80, 'El nombre').optional(),
    description: optionalPlainText(300, 'La descripción').optional(),
    priceMinor: priceMinor.optional(),
    imageUrl: imageUrl.optional(),
    isPublished: z.boolean().optional(),
    isAvailable: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'No hay cambios para guardar');

// ?page=1&limit=20&categoryId=<id>
export const listProductsQuery = paginationQuery.extend({
  categoryId: objectId.optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuery>;
