import type { Request, Response } from 'express';

import { archiveTable, createTable, getTable, listTables, updateTable } from './tables.service.js';
import type { CreateTableInput, ListTablesQuery, UpdateTableInput } from './tables.validation.js';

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
