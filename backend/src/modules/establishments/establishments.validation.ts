import { z } from 'zod';

// Accepts any IANA time zone, including names like America/Argentina/Buenos_Aires.
function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('es-AR', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const updateEstablishmentSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    timezone: z
      .string()
      .refine(isValidTimezone, 'Zona horaria inválida, por ejemplo America/Argentina/Buenos_Aires')
      .optional(),
    logoUrl: z
      .url({ protocol: /^https$/ })
      .max(500)
      .nullable()
      .optional(),
    brandColor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Color inválido, usá el formato #RRGGBB')
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'No hay cambios para guardar');

export type UpdateEstablishmentInput = z.infer<typeof updateEstablishmentSchema>;
