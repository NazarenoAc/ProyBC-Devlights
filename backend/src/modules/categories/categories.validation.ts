import { z } from 'zod';

import { plainText } from '../../utils/plain-text.js';

const sortOrder = z
  .number()
  .int('El orden tiene que ser un número entero')
  .min(0, 'El orden no puede ser negativo')
  .max(9999, 'El orden no puede ser mayor que 9999');

export const createCategorySchema = z.object({
  name: plainText(60, 'El nombre'),
  sortOrder: sortOrder.optional(),
  isPublished: z.boolean().optional(),
});

export const updateCategorySchema = z
  .object({
    name: plainText(60, 'El nombre').optional(),
    sortOrder: sortOrder.optional(),
    isPublished: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'No hay cambios para guardar');

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
