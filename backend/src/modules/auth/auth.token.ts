import type { CookieOptions } from 'express';
import { jwtVerify, SignJWT } from 'jose';

export const SESSION_COOKIE = 'gastroos_session';
const SESSION_HOURS = 12;
const ISSUER = 'gastroos';
const AUDIENCE = 'gastroos-staff';

export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

function secretKey(): Uint8Array {
  return new TextEncoder().encode(process.env.JWT_SECRET);
}

export function signSessionToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey());
}

export const SESSION_MAX_AGE_MS = SESSION_HOURS * 60 * 60 * 1000;

export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}
