import type { Request, Response } from 'express';

import { HttpError } from '../../errors/http-error.js';
import { createConsumption, listConsumptions, voidConsumption } from './consumptions.service.js';
import { idempotencyKeySchema, type CreateConsumptionInput } from './consumptions.validation.js';

type Params = { id: string; consumptionId: string };

export async function list(req: Request, res: Response): Promise<void> {
  const { id } = req.params as Params;
  res.json(await listConsumptions(req.auth, id));
}

export async function create(req: Request, res: Response): Promise<void> {
  const { id } = req.params as Params;
  const key = idempotencyKeySchema.safeParse(req.get('Idempotency-Key'));
  if (!key.success) throw new HttpError(422, 'Falta el header Idempotency-Key o no es válido');

  const { line, created } = await createConsumption(req.auth, id, key.data, req.body as CreateConsumptionInput);
  res.status(created ? 201 : 200).json(line);
}

export async function voidLine(req: Request, res: Response): Promise<void> {
  const { id, consumptionId } = req.params as Params;
  const { reason } = req.body as { reason: string };
  res.json(await voidConsumption(req.auth, id, consumptionId, reason));
}

export async function correct(req: Request, res: Response): Promise<void> {
  const { id, consumptionId } = req.params as Params;
  const { reason, quantity } = req.body as { reason: string; quantity: number };
  res.json(await voidConsumption(req.auth, id, consumptionId, reason, quantity));
}
