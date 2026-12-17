import type { Request, Response } from 'express';

import { getDashboardActivity, getDashboardOverview } from './dashboard.service.js';

export async function overview(req: Request, res: Response): Promise<void> {
  res.json(await getDashboardOverview(req.auth));
}

export async function activity(req: Request, res: Response): Promise<void> {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  res.json(await getDashboardActivity(req.auth, page, limit));
}
