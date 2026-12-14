import type { Request, Response } from 'express';

import {
  archiveTable,
  createTable,
  getTable,
  getTableQr,
  listTables,
  regenerateTableQr,
  updateTable,
} from './tables.service.js';
import type {
  CreateTableInput,
  ListTablesQuery,
  QrFormat,
  UpdateTableInput,
} from './tables.validation.js';

type IdParams = { id: string };

export async function list(req: Request, res: Response): Promise<void> {
  res.json(await listTables(req.auth, req.query as unknown as ListTablesQuery));
}

export async function get(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await getTable(req.auth, id));
}

export async function create(req: Request, res: Response): Promise<void> {
  res.status(201).json(await createTable(req.auth, req.body as CreateTableInput));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await updateTable(req.auth, id, req.body as UpdateTableInput));
}

export async function archive(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  await archiveTable(req.auth, id);
  res.status(204).end();
}

export async function qr(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  const { format } = req.query as unknown as { format: QrFormat };
  const image = await getTableQr(req.auth, id, format);

  res.set('Content-Type', image.format === 'svg' ? 'image/svg+xml; charset=utf-8' : 'image/png');
  res.set('Content-Disposition', `inline; filename="mesa-${image.number}-qr.${image.format}"`);
  // Regenerating the QR replaces the token, so the image must not be cached.
  res.set('Cache-Control', 'no-store');
  res.send(image.body);
}

export async function regenerateQr(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await regenerateTableQr(req.auth, id));
}
