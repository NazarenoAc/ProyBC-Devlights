import type { Request } from 'express';
import { rateLimit } from 'express-rate-limit';

interface Options {
  // Successful requests (status < 400) do not count.
  onlyFailed?: boolean;
  // What to count by. By default the client's IP.
  key?: (req: Request) => string;
}

// Limits how many requests can be made to a route in a time window (login, PIN, public routes).
export function rateLimiter(limit: number, minutes: number, options: Options = {}) {
  return rateLimit({
    windowMs: minutes * 60_000,
    limit,
    skipSuccessfulRequests: options.onlyFailed ?? false,
    ...(options.key && { keyGenerator: options.key }),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // A faked X-Forwarded-For is ignored on purpose (see app.ts); no need to warn about it.
    validate: { xForwardedForHeader: false },
    message: {
      message: 'Demasiados intentos. Esperá unos minutos y volvé a probar.',
    },
  });
}
