import type { Request, Response } from 'express';

import { archiveProduct, createProduct, getProduct, listProducts, updateProduct } from './products.service.js';
import type { CreateProductInput, ListProductsQuery, UpdateProductInput } from './products.validation.js';

type IdParams = { id: string };

export async function list(req: Request, res: Response): Promise<void> {
  res.json(await listProducts(req.auth, req.query as unknown as ListProductsQuery));
}

export async function get(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await getProduct(req.auth, id));
}

export async function create(req: Request, res: Response): Promise<void> {
  res.status(201).json(await createProduct(req.auth, req.body as CreateProductInput));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await updateProduct(req.auth, id, req.body as UpdateProductInput));
}

export async function archive(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  await archiveProduct(req.auth, id);
  res.status(204).end();
}
