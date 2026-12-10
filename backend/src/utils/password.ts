import { argon2id, hash } from 'argon2';

// Argon2id with the library defaults (64 MiB of memory, 3 passes), above the OWASP minimum.
export function hashPassword(plain: string): Promise<string> {
  return hash(plain, { type: argon2id });
}
