import type { Request, Response } from 'express';

import { getDashboardOverview } from './dashboard.service.js';

export async function overview(req: Request, res: Response): Promise<void> {
  res.json(await getDashboardOverview(req.auth));
}
