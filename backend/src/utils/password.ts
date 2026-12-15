import { argon2id, hash, verify } from 'argon2';

// Argon2id with the library defaults (64 MiB of memory, 3 passes), above the OWASP minimum.
export function hashPassword(plain: string): Promise<string> {
  return hash(plain, { type: argon2id });
}

export function verifyPassword(passwordHash: string, plain: string): Promise<boolean> {
  return verify(passwordHash, plain);
}
