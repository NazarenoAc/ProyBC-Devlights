import type { Request, Response } from 'express';

import { getEstablishment, updateEstablishment } from './establishments.service.js';
import type { UpdateEstablishmentInput } from './establishments.validation.js';

export async function get(req: Request, res: Response): Promise<void> {
  res.json(await getEstablishment(req.auth));
}

export async function update(req: Request, res: Response): Promise<void> {
  res.json(await updateEstablishment(req.auth, req.body as UpdateEstablishmentInput));
}
