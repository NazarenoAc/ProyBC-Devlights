import type { RequestHandler } from 'express';
import { z } from 'zod';

import { HttpError } from '../errors/http-error.js';

// Zod error messages in Spanish.
z.config(z.locales.es());

// A MongoDB id: 24 hexadecimal characters.
export const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Identificador inválido');

// Params of routes like /tables/:id
export const idParams = z.object({ id: objectId });

interface RequestSchemas {
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
}

// Checks params, query and body with Zod before the controller runs.
// Invalid data answers 422 with one message per field. Valid data replaces the original,
// so fields that are not in the schema never reach the controller or MongoDB.
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req, _res, next) => {
    const fields: Record<string, string> = {};
    const parsed: { params?: unknown; query?: unknown; body?: unknown } = {};

    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (result.success) {
        parsed[part] = result.data;
        continue;
      }
      for (const issue of result.error.issues) {
        const key = issue.path.map(String).join('.') || part;
        fields[key] ??= issue.message;
      }
    }

    if (Object.keys(fields).length > 0) {
      throw new HttpError(422, 'Revisá los datos ingresados', fields);
    }

    if ('params' in parsed) req.params = parsed.params as typeof req.params;
    if ('body' in parsed) req.body = parsed.body;
    // In Express 5 req.query is recalculated on every read, so it has to be pinned.
    if ('query' in parsed) {
      Object.defineProperty(req, 'query', { value: parsed.query, enumerable: true });
    }
    next();
  };
}

// Query of paginated lists: ?page=1&limit=20
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
