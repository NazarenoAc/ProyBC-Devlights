import type { Request, Response } from 'express';

import { getSession, login as loginUser, registerEstablishment } from './auth.service.js';
import { SESSION_COOKIE, SESSION_MAX_AGE_MS, sessionCookieOptions } from './auth.token.js';
import type { LoginInput, RegisterInput } from './auth.validation.js';

export async function register(req: Request, res: Response): Promise<void> {
  res.status(201).json(await registerEstablishment(req.body as RegisterInput));
}

export async function login(req: Request, res: Response): Promise<void> {
  const { token, session } = await loginUser(req.body as LoginInput);
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions,
    maxAge: SESSION_MAX_AGE_MS,
  });
  res.json(session);
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
  res.status(204).end();
}

export async function me(req: Request, res: Response): Promise<void> {
  res.json(await getSession(req.auth));
}
