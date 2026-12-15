import { z } from 'zod';

import { paginationQuery } from '../../middlewares/validate.js';
import { TABLE_STATUSES } from './table.model.js';

// Optional text that clears to null when the field is sent empty.
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} no puede superar los ${max} caracteres`)
    .transform((value) => (value === '' ? null : value));

const tableNumber = z
  .number()
  .int('Tiene que ser un número entero positivo')
  .min(1, 'Tiene que ser un número entero positivo')
  .max(9999, 'El número no puede ser mayor que 9999');

const capacity = z
  .number()
  .int('La capacidad tiene que ser un número entero positivo')
  .min(1, 'La capacidad tiene que ser un número entero positivo')
  .max(50, 'La capacidad no puede ser mayor que 50');

export const createTableSchema = z.object({
  number: tableNumber,
  capacity,
  name: optionalText(80, 'El nombre').optional(),
  sector: optionalText(60, 'El sector').optional(),
});

export const updateTableSchema = z
  .object({
    number: tableNumber.optional(),
    capacity: capacity.optional(),
    name: optionalText(80, 'El nombre').optional(),
    sector: optionalText(60, 'El sector').optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'No hay cambios para guardar');

// Optional text for query strings: an empty value means "no filter".
const optionalQueryText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value === '' ? undefined : value));

// ?page=1&limit=20&sector=Salón&status=AVAILABLE&search=8
export const listTablesQuery = paginationQuery.extend({
  sector: optionalQueryText(60),
  status: z.enum(TABLE_STATUSES).optional(),
  // Table number or name; the service escapes it before using it as a regular expression.
  search: optionalQueryText(80),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;
export type ListTablesQuery = z.infer<typeof listTablesQuery>;

// ?format=png (default) or ?format=svg
export const qrQuery = z.object({
  format: z.enum(['png', 'svg']).default('png'),
});

export type QrFormat = z.infer<typeof qrQuery>['format'];
