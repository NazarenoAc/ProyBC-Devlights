import type { Request, Response } from 'express';

import { createUser, listUsers, updateUser } from './users.service.js';
import type { CreateUserInput, UpdateUserInput } from './users.validation.js';

export async function list(req: Request, res: Response): Promise<void> {
  const { page, limit } = req.query as unknown as {
    page: number;
    limit: number;
  };
  res.json(await listUsers(req.auth, page, limit));
}

export async function create(req: Request, res: Response): Promise<void> {
  res.status(201).json(await createUser(req.auth, req.body as CreateUserInput));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params as { id: string };
  res.json(await updateUser(req.auth, id, req.body as UpdateUserInput));
}
