import { z } from 'zod';

import { paginationQuery } from '../../middlewares/validate.js';
import { SERVICE_REQUEST_TYPES } from './service-request.model.js';

// The customer only says which button was pressed. Everything else comes from the credential.
export const createServiceRequestSchema = z.object({
  type: z.enum(SERVICE_REQUEST_TYPES),
});

// open: what the cashier has to attend now (oldest first). recent: everything, newest first.
export const listServiceRequestsQuery = paginationQuery.extend({
  scope: z.enum(['open', 'recent']).default('open'),
});

export const cancelServiceRequestSchema = z.object({
  reason: z.string().trim().min(1, 'Indicá el motivo').max(200, 'Máximo 200 caracteres'),
});

export type CreateServiceRequestInput = z.infer<typeof createServiceRequestSchema>;
export type ListServiceRequestsQuery = z.infer<typeof listServiceRequestsQuery>;
export type CancelServiceRequestInput = z.infer<typeof cancelServiceRequestSchema>;
