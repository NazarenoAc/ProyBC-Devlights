import type { CookieOptions } from 'express';
import { jwtVerify, SignJWT } from 'jose';

// Staff session: one JWT in an HttpOnly cookie that lasts a shift. No refresh tokens in the MVP.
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

// Returns the user id and when the token was issued (in seconds), or null if the token is missing,
// forged, expired or for someone else.
export async function verifySessionToken(token: string): Promise<{ userId: string; issuedAt: number } | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE,
      requiredClaims: ['sub', 'iat'],
    });
    return payload.sub && payload.iat !== undefined ? { userId: payload.sub, issuedAt: payload.iat } : null;
  } catch {
    return null;
  }
}
