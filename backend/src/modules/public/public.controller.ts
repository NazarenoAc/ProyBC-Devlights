import type { Request, Response } from 'express';

import { getPublicMenu, getPublicTable } from './public.service.js';

export async function getTable(req: Request, res: Response): Promise<void> {
  const { qrToken } = req.params as { qrToken: string };
  // A revoked or swapped QR must stop working immediately, so the answer is never cached.
  res.set('Cache-Control', 'no-store');
  res.json(await getPublicTable(qrToken));
}

export async function getMenu(req: Request, res: Response): Promise<void> {
  const { qrToken } = req.params as { qrToken: string };
  // Same reason as the table: a revoked QR, an unpublished product or a new price must show up right away.
  res.set('Cache-Control', 'no-store');
  res.json(await getPublicMenu(qrToken));
}
