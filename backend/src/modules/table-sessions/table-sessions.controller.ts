import type { Request, Response } from 'express';

import { CUSTOMER_COOKIE, customerCookieOptions, getCustomerSession, joinTable } from './customer-access.service.js';
import { closeSession, getActiveSession, issueAdmission, listSessions, openSession } from './table-sessions.service.js';
import type { JoinTableInput, OpenSessionInput } from './table-sessions.validation.js';

type IdParams = { id: string };

export async function open(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  const { guestCount } = req.body as OpenSessionInput;
  res.status(201).json(await openSession(req.auth, id, guestCount));
}

export async function close(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await closeSession(req.auth, id));
}

export async function history(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  res.json(await listSessions(req.auth, id, page, limit));
}

export async function active(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await getActiveSession(req.auth, id));
}

export async function admit(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  const admission = await issueAdmission(req.auth, id);
  // The PIN must not stay in any cache.
  res.set('Cache-Control', 'no-store');
  res.status(201).json(admission);
}

type QrParams = { qrToken: string };

export async function join(req: Request, res: Response): Promise<void> {
  const { qrToken } = req.params as QrParams;
  const { pin } = req.body as JoinTableInput;
  const { token } = await joinTable(qrToken, pin, req.cookies?.[CUSTOMER_COOKIE]);
  if (token) res.cookie(CUSTOMER_COOKIE, token, customerCookieOptions);
  res.set('Cache-Control', 'no-store');
  res.json({ authorized: true });
}

export async function customerSession(req: Request, res: Response): Promise<void> {
  const { qrToken } = req.params as QrParams;
  res.set('Cache-Control', 'no-store');
  res.json(await getCustomerSession(qrToken, req.cookies?.[CUSTOMER_COOKIE]));
}
