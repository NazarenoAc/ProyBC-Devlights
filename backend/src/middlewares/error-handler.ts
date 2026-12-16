import type { ErrorRequestHandler, RequestHandler } from 'express';

import { HttpError } from '../errors/http-error.js';

// Goes after every route: nothing matched the request.
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: 'Recurso no encontrado' });
};

// Goes last. Without it, Express answers errors with the full stack trace.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, fields: err.fields });
    return;
  }

  // Errors from express.json(): the body is not valid JSON or is too big.
  const type: unknown = err?.type;
  if (type === 'entity.parse.failed') {
    res.status(400).json({ message: 'El cuerpo del pedido no es un JSON válido' });
    return;
  }
  if (type === 'entity.too.large') {
    res.status(413).json({ message: 'El pedido es demasiado grande' });
    return;
  }
  // Other errors of a badly built request (unsupported charset or encoding, aborted upload...).
  // They are the client's fault, so they are answered as such and not logged as server errors.
  const status: unknown = err?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({ message: 'No se pudo leer el pedido' });
    return;
  }

  console.error(err);
  res.status(500).json({ message: 'Ocurrió un error inesperado' });
};
