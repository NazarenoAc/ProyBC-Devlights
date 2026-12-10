import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => {
  res.json({ message: 'API de gastroOS funcionando' });
});

app.use((_req, res) => {
  res.status(404).json({ message: 'Recurso no encontrado' });
});

// Without this, Express answers errors with the full stack trace.
const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Ocurrió un error inesperado' });
};
app.use(errorHandler);
