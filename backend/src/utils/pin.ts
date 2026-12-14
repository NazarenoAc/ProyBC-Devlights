import { createHmac, randomInt } from 'node:crypto';

import type { Types } from 'mongoose';

// A random 6-digit PIN, like "048213".
export function generatePin(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

// What is stored instead of the PIN: an HMAC with a server secret, so a copy of the database is not
// enough to find the PIN. It is tied to its admission, so the same PIN gives a different value in
// another admission.
export function pinDigest(admissionId: Types.ObjectId, pin: string): string {
  return createHmac('sha256', process.env.PIN_SECRET!)
    .update(`table-admission-pin:${admissionId.toString()}:${pin}`)
    .digest('base64url');
}
