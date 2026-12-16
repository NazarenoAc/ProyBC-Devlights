import type { Request, Response } from 'express';

import {
  archiveCategory,
  createCategory,
  getCategory,
  listCategories,
  updateCategory,
} from './categories.service.js';
import type { CreateCategoryInput, UpdateCategoryInput } from './categories.validation.js';

type IdParams = { id: string };

export async function list(req: Request, res: Response): Promise<void> {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  res.json(await listCategories(req.auth, page, limit));
}

export async function get(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await getCategory(req.auth, id));
}

export async function create(req: Request, res: Response): Promise<void> {
  res.status(201).json(await createCategory(req.auth, req.body as CreateCategoryInput));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await updateCategory(req.auth, id, req.body as UpdateCategoryInput));
}

export async function archive(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  await archiveCategory(req.auth, id);
  res.status(204).end();
}
