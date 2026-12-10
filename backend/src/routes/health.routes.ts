import { Router } from 'express';

import { isDatabaseReady } from '../config/database.js';

export const healthRouter = Router();

healthRouter.get('/live', (_req, res) => {
  res.json({ status: 'ok' });
});

healthRouter.get('/ready', (_req, res) => {
  if (isDatabaseReady()) {
    res.json({ status: 'ready' });
    return;
  }
  res.status(503).json({ status: 'not_ready' });
});
