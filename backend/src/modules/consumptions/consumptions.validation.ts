import { z } from 'zod';

import { objectId } from '../../middlewares/validate.js';
import { optionalPlainText, plainText } from '../../utils/plain-text.js';
import { MAX_QUANTITY } from './consumption.model.js';

const quantity = z
  .number()
  .int('La cantidad tiene que ser un número entero')
  .min(1, 'La cantidad mínima es 1')
  .max(MAX_QUANTITY, `La cantidad máxima es ${MAX_QUANTITY}`);

// The price is never accepted from the browser: the server looks it up.
export const createConsumptionSchema = z.object({
  productId: objectId,
  quantity,
  note: optionalPlainText(200, 'La nota').optional(),
});

export const voidConsumptionSchema = z.object({ reason: plainText(200, 'El motivo') });

export const correctConsumptionSchema = z.object({ quantity, reason: plainText(200, 'El motivo') });

export const consumptionParams = z.object({ id: objectId, consumptionId: objectId });

// No ':' allowed, so a client key can never clash with the ones used by corrections.
export const idempotencyKeySchema = z.string().regex(/^[A-Za-z0-9_-]{8,100}$/);

export type CreateConsumptionInput = z.infer<typeof createConsumptionSchema>;
