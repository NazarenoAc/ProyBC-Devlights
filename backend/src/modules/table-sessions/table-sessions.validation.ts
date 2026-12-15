import { z } from 'zod';

// Occupying a table by hand. The number of guests is optional; the body may be empty.
export const openSessionSchema = z
  .object({
    guestCount: z.number().int().min(1).max(100).optional(),
  })
  .default({});

export type OpenSessionInput = z.infer<typeof openSessionSchema>;

// The PIN a customer types to enter the table.
export const joinTableSchema = z.object({
  pin: z.string().regex(/^\d{6}$/, 'El PIN tiene 6 números'),
});

export type JoinTableInput = z.infer<typeof joinTableSchema>;
