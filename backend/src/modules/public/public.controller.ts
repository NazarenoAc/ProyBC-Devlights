import type { Request, Response } from 'express';

import { getPublicTable } from './public.service.js';

export async function getTable(req: Request, res: Response): Promise<void> {
  const { qrToken } = req.params as { qrToken: string };
  // A revoked or swapped QR must stop working immediately, so the answer is never cached.
  res.set('Cache-Control', 'no-store');
  res.json(await getPublicTable(qrToken));
}
