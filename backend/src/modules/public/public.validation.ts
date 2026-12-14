import { z } from 'zod';

// The QR token is only checked loosely: any unknown token answers the same generic 404,
// so a malformed one must not reveal whether it could exist.
export const publicTableParams = z.object({
  qrToken: z.string().trim().min(1).max(64),
});
