import type { Request, Response } from 'express';

import {
  acceptServiceRequest,
  cancelServiceRequest,
  createServiceRequest,
  getCurrentRequests,
  listServiceRequests,
  resolveServiceRequest,
} from './service-requests.service.js';
import type {
  CancelServiceRequestInput,
  CreateServiceRequestInput,
  ListServiceRequestsQuery,
} from './service-requests.validation.js';

type IdParams = { id: string };

// Customer. 201 when a request was created; 200 with the open one when it already existed.
export async function create(req: Request, res: Response): Promise<void> {
  const { type } = req.body as CreateServiceRequestInput;
  const { request, created } = await createServiceRequest(req.customer, type);
  res.set('Cache-Control', 'no-store');
  res.status(created ? 201 : 200).json(request);
}

export async function current(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'no-store');
  res.json(await getCurrentRequests(req.customer));
}

// Staff.
export async function list(req: Request, res: Response): Promise<void> {
  res.json(await listServiceRequests(req.auth, req.query as unknown as ListServiceRequestsQuery));
}

export async function accept(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await acceptServiceRequest(req.auth, id));
}

export async function resolve(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  res.json(await resolveServiceRequest(req.auth, id));
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const { id } = req.params as IdParams;
  const { reason } = req.body as CancelServiceRequestInput;
  res.json(await cancelServiceRequest(req.auth, id, reason));
}
